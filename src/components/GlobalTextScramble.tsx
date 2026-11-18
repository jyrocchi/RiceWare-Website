"use client";

import { useEffect, useRef } from "react";
import "./ScrambleHover.css";

export const globalScrambleHoverEvent = "riceware:global-scramble-hover";
const ignored = '[data-scramble-exclude], svg, input, textarea, select, [contenteditable], .rw-global-scramble, .rw-scramble__overlay';
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&";
const radius = 4;
const duration = 320;
const shuffleInterval = 40;
const isLetterOrNumber = /[\p{L}\p{N}]/u;
const tones = ["scarlet", "white", "deep-scarlet", "on-fill"] as const;
type Tone = (typeof tones)[number];
type Hit = { text: Text; index: number; value: string; range: Range; rect: DOMRect };

function toneFor(element: Element): Tone {
  const style = getComputedStyle(element);
  if (style.getPropertyValue("--rw-scramble-filled-accent").trim()) return "on-fill";
  const base = element.closest("[data-scramble-base]")?.getAttribute("data-scramble-base");
  if (base === "red") return "white";
  if (base === "white") return "scarlet";
  const rgb = style.color.match(/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/);
  if (!rgb) return "scarlet";
  const [, r, g, b] = rgb.map(Number);
  if (r >= 125 && r > g * 1.6 && r > b * 1.45) return "white";
  return .2126 * r + .7152 * g + .0722 * b < 100 ? "deep-scarlet" : "scarlet";
}

function characterAt(x: number, y: number, segmenter: Intl.Segmenter | null): Hit | null {
  const element = document.elementFromPoint(x, y);
  if (!element || element.closest(ignored)) return null;
  const caret = document.caretPositionFromPoint?.(x, y);
  const legacy = caret ? null : document.caretRangeFromPoint?.(x, y);
  const text = caret?.offsetNode ?? legacy?.startContainer;
  const offset = caret?.offset ?? legacy?.startOffset;
  if (!(text instanceof Text) || offset === undefined || !element.contains(text) || text.parentElement?.closest(ignored)) return null;

  // A caret sits at a boundary, so the character under the pointer may be on
  // either side. Check their actual rectangles, including on wrapped lines.
  const segments = segmenter?.segment(text.data);
  const visited = new Set<number>();
  let closest: Hit | null = null;
  for (const position of [offset, offset - 1]) {
    if (position < 0 || position >= text.length) continue;
    const { segment, index } = segments?.containing(position) ?? { segment: text.data[position], index: position };
    if (visited.has(index)) continue;
    visited.add(index);
    const range = document.createRange();
    range.setStart(text, index);
    range.setEnd(text, index + segment.length);
    for (const rect of range.getClientRects()) {
      if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) continue;
      if (!closest || Math.abs(x - rect.left - rect.width / 2) < Math.abs(x - closest.rect.left - closest.rect.width / 2)) {
        closest = { text, index, value: segment, range, rect };
      }
    }
  }
  return closest && isLetterOrNumber.test(closest.value) ? closest : null;
}

function neighboringCharacters(hit: Hit, segmenter: Intl.Segmenter | null): Hit[] {
  const segments = segmenter?.segment(hit.text.data);
  const collect = (direction: -1 | 1) => {
    const result: Hit[] = [];
    let position = direction === -1 ? hit.index - 1 : hit.index + hit.value.length;
    while (position >= 0 && position < hit.text.length && result.length < radius) {
      const { segment: value, index } = segments?.containing(position) ?? { segment: hit.text.data[position], index: position };
      position = direction === -1 ? index - 1 : index + value.length;
      const range = document.createRange();
      range.setStart(hit.text, index);
      range.setEnd(hit.text, index + value.length);
      const rect = range.getBoundingClientRect();
      if (Math.abs(rect.top - hit.rect.top) > 1) break;
      if (rect.width && isLetterOrNumber.test(value)) result.push({ text: hit.text, index, value, range, rect });
    }
    return result;
  };
  return [...collect(-1).reverse(), hit, ...collect(1)];
}

export function GlobalTextScramble() {
  const surfaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const surface = surfaceRef.current;
    const registry = typeof Highlight === "function" ? CSS.highlights : undefined;
    if (!surface || !registry) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
    const measure = document.createElement("canvas").getContext("2d");
    let point: { x: number; y: number } | null = null;
    let active: Hit | null = null;
    let activeTone: Tone | null = null;
    let frame = 0;
    let animation = 0;
    let slots: { character: Hit; glyph: HTMLSpanElement; width: number; candidates: string }[] = [];

    const publish = (tone: Tone | null) => document.dispatchEvent(new CustomEvent(globalScrambleHoverEvent, { detail: tone }));

    const clear = () => {
      if (!active) return;
      cancelAnimationFrame(animation);
      animation = 0;
      for (const tone of tones) registry.delete(`rw-global-${tone}`);
      registry.delete("rw-global-hidden");
      surface.replaceChildren();
      slots = [];
      active = activeTone = null;
      publish(null);
    };

    const positionGlyph = ({ character, glyph, width: glyphWidth }: (typeof slots)[number]) => {
      const { left, top, height, width } = character.rect;
      Object.assign(glyph.style, {
        left: `${left}px`, top: `${top}px`, lineHeight: `${height}px`,
        transform: glyphWidth > width ? `scaleX(${width / glyphWidth})` : "",
      });
    };

    const refresh = () => {
      frame = 0;
      const hit = point && !document.hidden ? characterAt(point.x, point.y, segmenter) : null;
      const source = hit?.text.parentElement;
      if (!hit || !source) return clear();
      const tone = toneFor(source);
      if (hit.text === active?.text && hit.index === active.index && hit.value === active.value && tone === activeTone) {
        for (const slot of slots) {
          slot.character.rect = slot.character.range.getBoundingClientRect();
          positionGlyph(slot);
        }
        return;
      }

      clear();
      active = hit;
      activeTone = tone;
      publish(tone);
      const characters = neighboringCharacters(hit, segmenter);
      const ranges = characters.map(({ range }) => range);
      registry.set(`rw-global-${tone}`, new Highlight(...ranges));
      if (reduced.matches) return;

      const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(source);
      const font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
      slots = characters.map((character) => {
        const glyph = document.createElement("span");
        glyph.className = "rw-global-scramble__glyph";
        glyph.dataset.tone = tone;
        glyph.style.font = font;
        surface.append(glyph);
        return { character, glyph, width: 0, candidates: alphabet.replace(character.value.toUpperCase(), "") };
      });
      const hidden = new Highlight(...ranges);
      hidden.priority = 1;
      registry.set("rw-global-hidden", hidden);
      const start = performance.now();
      let lastShuffle = -Infinity;

      const tick = (now: number) => {
        if (!hit.text.isConnected) return clear();
        const elapsed = now - start;
        const shuffle = elapsed - lastShuffle >= shuffleInterval;
        if (shuffle && measure) measure.font = font;
        slots.forEach((slot, index) => {
          if (!slot.glyph.parentNode) return;
          const revealAt = duration * (.43 + .57 * index / Math.max(1, slots.length - 1));
          if (elapsed >= revealAt || elapsed >= duration) {
            hidden.delete(slot.character.range);
            slot.glyph.remove();
          } else if (shuffle) {
            const candidates = slot.candidates.replace(slot.glyph.textContent ?? "", "");
            const letter = candidates[Math.floor(Math.random() * candidates.length)];
            slot.glyph.textContent = letter;
            slot.width = measure?.measureText(letter).width ?? 0;
            positionGlyph(slot);
          }
        });
        if (shuffle) lastShuffle = elapsed;
        if (hidden.size) animation = requestAnimationFrame(tick);
        else {
          registry.delete("rw-global-hidden");
          animation = 0;
          slots = [];
        }
      };
      tick(start);
    };

    const schedule = () => { if (point && !frame) frame = requestAnimationFrame(refresh); };
    const move = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType !== "mouse") return;
      point = { x: event.clientX, y: event.clientY };
      schedule();
    };
    const leave = () => {
      point = null;
      cancelAnimationFrame(frame);
      frame = 0;
      clear();
    };
    const exit = (event: PointerEvent) => { if (event.pointerType === "mouse" && !event.relatedTarget) leave(); };
    const sync = () => { clear(); schedule(); };
    const blur = () => { for (const tone of tones) registry.delete(`rw-focus-${tone}`); };
    const focus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.matches(":focus-visible") || target.closest(ignored) || target.matches("[data-scramble-base]") || target.querySelector("[data-scramble-base]")) return;
      const ranges = new Map<Tone, Highlight>();
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const source = node.parentElement;
        if (!source || source.closest(ignored) || !node.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const tone = toneFor(source);
        if (!ranges.has(tone)) ranges.set(tone, new Highlight());
        ranges.get(tone)?.add(range);
      }
      for (const [tone, highlight] of ranges) registry.set(`rw-focus-${tone}`, highlight);
    };

    document.addEventListener("pointerover", move, { passive: true });
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", exit);
    document.addEventListener("pointercancel", leave);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("blur", leave);
    fine.addEventListener("change", leave);
    reduced.addEventListener("change", sync);
    return () => {
      document.removeEventListener("pointerover", move);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", exit);
      document.removeEventListener("pointercancel", leave);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("blur", leave);
      fine.removeEventListener("change", leave);
      reduced.removeEventListener("change", sync);
      leave();
      blur();
    };
  }, []);

  return <div className="rw-global-scramble" ref={surfaceRef} aria-hidden="true" />;
}
