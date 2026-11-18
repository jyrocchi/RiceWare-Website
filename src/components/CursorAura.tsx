"use client";

import { useEffect, useRef } from "react";
import { globalScrambleHoverEvent } from "./GlobalTextScramble";
import "./CursorAura.css";

type CursorAuraProps = {
  ringFollow?: number;
  haloFollow?: number;
  trailFollow?: number;
};

const interactiveSelector = '[data-scramble-base], a[href], button:not(:disabled), summary, [role="button"]';

export function CursorAura({ ringFollow = 0.30, haloFollow = 0.17, trailFollow = 0.09 }: CursorAuraProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const ring = ringRef.current;
    const halo = haloRef.current;
    const trail = trailRef.current;
    if (!wrapper || !ring || !halo || !trail) return;

    const fine = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forcedColors = window.matchMedia("(forced-colors: active)");
    const layers = ([[ring, ringFollow], [halo, haloFollow], [trail, trailFollow]] as const)
      .map(([element, follow]) => ({ element, follow: Math.min(1, Math.max(0.01, follow)), x: 0, y: 0 }));
    const target = { x: 0, y: 0 };
    let frame = 0;
    let hitTestFrame = 0;
    let lastFrame = 0;
    let visible = false;
    let listening = false;
    let interactive = false;
    let globalTone: string | null = null;

    const place = ({ element, x, y }: (typeof layers)[number]) => {
      element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };

    const animate = (now: number) => {
      const elapsed = lastFrame ? Math.min(now - lastFrame, 50) : 1000 / 60;
      lastFrame = now;
      let moving = false;
      for (const layer of layers) {
        const dx = target.x - layer.x;
        const dy = target.y - layer.y;
        if (Math.abs(dx) + Math.abs(dy) < 0.4) {
          layer.x = target.x;
          layer.y = target.y;
        } else {
          const factor = 1 - (1 - layer.follow) ** (elapsed / (1000 / 60));
          layer.x += dx * factor;
          layer.y += dy * factor;
          moving = true;
        }
        place(layer);
      }
      frame = moving ? requestAnimationFrame(animate) : 0;
      if (!moving) lastFrame = 0;
    };

    const updateAppearance = () => {
      wrapper.toggleAttribute("data-interactive", interactive || Boolean(globalTone));
      wrapper.toggleAttribute("data-inverted", globalTone === "white");
    };
    const classify = (node: EventTarget | null) => {
      const control = node instanceof Element ? node.closest(interactiveSelector) : null;
      interactive = Boolean(control);
      updateAppearance();
    };
    const onGlobalHover = (event: Event) => {
      globalTone = (event as CustomEvent<string | null>).detail;
      updateAppearance();
    };

    const hide = () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(hitTestFrame);
      frame = hitTestFrame = lastFrame = 0;
      visible = false;
      delete wrapper.dataset.visible;
      globalTone = null;
      classify(null);
    };

    const handlePointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || document.hidden) return;
      target.x = event.clientX;
      target.y = event.clientY;
      classify(event.target);
      if (!visible) {
        visible = true;
        for (const layer of layers) {
          layer.x = target.x;
          layer.y = target.y;
          place(layer);
        }
        wrapper.dataset.visible = "";
      } else if (!frame && layers.some((layer) => layer.x !== target.x || layer.y !== target.y)) {
        frame = requestAnimationFrame(animate);
      }
    };

    const handleExit = (event: PointerEvent) => { if (event.pointerType === "mouse" && !event.relatedTarget) hide(); };
    const handleDown = (event: PointerEvent) => { if (event.pointerType !== "mouse") hide(); };
    const refreshTarget = () => {
      if (!visible || hitTestFrame) return;
      hitTestFrame = requestAnimationFrame(() => {
        hitTestFrame = 0;
        classify(document.elementFromPoint(target.x, target.y));
      });
    };

    const toggleListeners = (enabled: boolean) => {
      if (listening === enabled) return;
      listening = enabled;
      if (enabled) {
        document.addEventListener("pointermove", handlePointer, { passive: true });
        document.addEventListener(globalScrambleHoverEvent, onGlobalHover);
        document.addEventListener("pointerover", handlePointer, { passive: true });
        document.addEventListener("pointerout", handleExit);
        document.addEventListener("pointerdown", handleDown, { passive: true });
        document.addEventListener("pointercancel", hide);
        document.addEventListener("visibilitychange", hide);
        window.addEventListener("scroll", refreshTarget, { capture: true, passive: true });
        window.addEventListener("blur", hide);
      } else {
        document.removeEventListener("pointermove", handlePointer);
        document.removeEventListener(globalScrambleHoverEvent, onGlobalHover);
        document.removeEventListener("pointerover", handlePointer);
        document.removeEventListener("pointerout", handleExit);
        document.removeEventListener("pointerdown", handleDown);
        document.removeEventListener("pointercancel", hide);
        document.removeEventListener("visibilitychange", hide);
        window.removeEventListener("scroll", refreshTarget, true);
        window.removeEventListener("blur", hide);
        hide();
      }
    };

    const sync = () => toggleListeners(fine.matches && !reduced.matches && !forcedColors.matches);
    sync();
    fine.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    forcedColors.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      forcedColors.removeEventListener("change", sync);
      toggleListeners(false);
    };
  }, [ringFollow, haloFollow, trailFollow]);

  return (
    <div ref={wrapperRef} className="rw-cursor-aura" aria-hidden="true">
      <div ref={trailRef} className="rw-cursor-aura__trail"><i /></div>
      <div ref={haloRef} className="rw-cursor-aura__halo"><i /></div>
      <div ref={ringRef} className="rw-cursor-aura__ring"><i /></div>
    </div>
  );
}
