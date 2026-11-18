"use client";

import { useEffect, useRef } from "react";
import "./ScrambleHover.css";

const characterSet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&";
const interactiveSelector = "a[href], button, summary";

type ScrambleHoverProps = {
  children: string;
  base?: "white" | "red";
  duration?: number;
  className?: string;
  /** Delegate keyboard feedback to the existing control. */
  withinControl?: boolean;
};

export function ScrambleHover({ children, base = "white", duration = 480, className = "", withinControl = false }: ScrambleHoverProps) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const originalRef = useRef<HTMLSpanElement>(null);
  const overlayRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const original = originalRef.current;
    const overlay = overlayRef.current;
    if (!host || !original || !overlay || host.closest("[data-scramble-exclude]")) return;

    const trigger = (withinControl && host.closest<HTMLElement>(interactiveSelector)) || host;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const restore = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      delete host.dataset.scrambling;
      overlay.replaceChildren();
    };

    const play = () => {
      restore();
      const text = original.firstChild;
      if (reduced.matches || !text || !(duration > 0) || document.hidden) return;

      // The real text sets all line breaks. Measure its glyphs once; the overlay
      // can then change characters without touching the flow or accessible name.
      const origin = overlay.getBoundingClientRect();
      const range = document.createRange();
      const fragment = document.createDocumentFragment();
      const glyphs: { node: HTMLSpanElement; value: string; replace: boolean; width: number }[] = [];
      const metrics = document.createElement("canvas").getContext("2d");
      const widths = new Map<string, number>();
      if (metrics) {
        const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(original);
        metrics.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
        for (const glyph of characterSet) {
          const measure = metrics.measureText(glyph);
          widths.set(glyph, Math.max(measure.width, measure.actualBoundingBoxRight));
        }
      }
      const segmented = typeof Intl.Segmenter === "function" ? new Intl.Segmenter().segment(children) : null;
      let offset = 0;
      const segments = segmented ?? Array.from(children, (segment) => {
        const index = offset;
        offset += segment.length;
        return { segment, index };
      });
      for (const { segment, index } of segments) {
        if (/^\s+$/u.test(segment)) continue;
        range.setStart(text, index);
        range.setEnd(text, index + segment.length);
        const rect = range.getBoundingClientRect();
        if (!rect.width) continue;
        const node = document.createElement("span");
        node.className = "rw-scramble__glyph";
        node.style.left = `${rect.left - origin.left}px`;
        node.style.top = `${rect.top - origin.top}px`;
        node.style.lineHeight = `${rect.height}px`;
        glyphs.push({ node, value: segment, replace: /[\p{L}\p{N}]/u.test(segment), width: rect.width });
        fragment.append(node);
      }

      if (!glyphs.some(({ replace }) => replace)) return;
      overlay.append(fragment);
      host.dataset.scrambling = "";
      const start = performance.now();
      let lastChange = -Infinity;

      const tick = (now: number) => {
        const progress = (now - start) / duration;
        if (progress >= 1) return restore();
        if (now - lastChange >= 32) {
          glyphs.forEach(({ node, value, replace, width }, index) => {
            const reveal = 0.12 + 0.84 * index / Math.max(1, glyphs.length - 1);
            const originalGlyph = !replace || progress >= reveal;
            const next = originalGlyph ? value : characterSet[Math.floor(Math.random() * characterSet.length)];
            if (node.textContent !== next) node.textContent = next;
            const advance = widths.get(next) ?? width;
            // Fit a wide random glyph in a narrow slot without cutting off its strokes.
            node.style.transform = !originalGlyph && advance > width ? `scaleX(${width / advance})` : "";
          });
          lastChange = now;
        }
        frame = requestAnimationFrame(tick);
      };
      tick(start);
    };

    const focus = () => {
      if (!trigger.matches(":focus-visible")) return;
      host.dataset.scrambleActive = "";
      play();
    };
    const blur = () => {
      delete host.dataset.scrambleActive;
      restore();
    };

    trigger.addEventListener("focus", focus);
    trigger.addEventListener("blur", blur);
    trigger.addEventListener("pointerdown", restore);
    reduced.addEventListener("change", restore);
    window.addEventListener("resize", restore);
    window.addEventListener("blur", restore);
    document.addEventListener("visibilitychange", restore);
    return () => {
      trigger.removeEventListener("focus", focus);
      trigger.removeEventListener("blur", blur);
      trigger.removeEventListener("pointerdown", restore);
      reduced.removeEventListener("change", restore);
      window.removeEventListener("resize", restore);
      window.removeEventListener("blur", restore);
      document.removeEventListener("visibilitychange", restore);
      restore();
      delete host.dataset.scrambleActive;
    };
  }, [children, duration, withinControl]);

  return (
    <span ref={hostRef} className={`rw-scramble ${className}`.trim()} data-scramble-base={base} tabIndex={withinControl ? undefined : 0}>
      <span ref={originalRef} className="rw-scramble__original">{children}</span>
      <span ref={overlayRef} className="rw-scramble__overlay" aria-hidden="true" />
    </span>
  );
}
