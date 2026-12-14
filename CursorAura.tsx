"use client";

import { useEffect, useRef } from "react";
import "./CursorAura.css";

type CursorAuraProps = {
  /** CSS selector for the area where the aura should appear, e.g. "main". */
  scopeSelector?: string;
  /** Class of interactive scramble text for which the aura responds. */
  interactiveSelector?: string;
  className?: string;
};

/** Decorative aura that follows the mouse and inverts on red scramble text. */
export function CursorAura({
  scopeSelector = "body",
  interactiveSelector = ".rw-scramble, .scramble, a, button",
  className = "",
}: CursorAuraProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.querySelector(scopeSelector);
    const wrapper = wrapperRef.current;
    const ring = ringRef.current;
    const halo = haloRef.current;
    const trail = trailRef.current;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || !wrapper || !ring || !halo || !trail || !finePointer.matches || reduceMotion.matches) {
      return;
    }

    let frame = 0;
    let initialized = false;
    const target = { x: 0, y: 0 };
    const ringPos = { x: 0, y: 0 };
    const haloPos = { x: 0, y: 0 };
    const trailPos = { x: 0, y: 0 };

    function place(element: HTMLDivElement, x: number, y: number) {
      element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    }

    function animate() {
      // The three independent speeds create a small elastic afterimage.
      const layers = [
        [ringPos, ring, 0.3],
        [haloPos, halo, 0.17],
        [trailPos, trail, 0.09],
      ] as const;
      let unsettled = false;
      for (const [pos, el, ease] of layers) {
        pos.x += (target.x - pos.x) * ease;
        pos.y += (target.y - pos.y) * ease;
        if (Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.45) unsettled = true;
        place(el!, pos.x, pos.y);
      }
      frame = unsettled ? requestAnimationFrame(animate) : 0;
    }

    function handleMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const node = event.target;
      if (!(node instanceof Element) || !root!.contains(node)) {
        wrapper!.classList.remove("rw-cursor-aura--visible");
        return;
      }

      target.x = event.clientX;
      target.y = event.clientY;
      if (!initialized) {
        initialized = true;
        for (const pos of [ringPos, haloPos, trailPos]) {
          pos.x = target.x;
          pos.y = target.y;
        }
        place(ring!, target.x, target.y);
        place(halo!, target.x, target.y);
        place(trail!, target.x, target.y);
      }

      const interactive = node.closest(interactiveSelector);
      const redText = node.closest('.rw-scramble--red, .scramble[data-base="red"]');
      wrapper!.classList.add("rw-cursor-aura--visible");
      wrapper!.classList.toggle("rw-cursor-aura--active", Boolean(interactive));
      wrapper!.classList.toggle("rw-cursor-aura--white", Boolean(redText));
      if (!frame) frame = requestAnimationFrame(animate);
    }

    const hide = () => wrapper!.classList.remove("rw-cursor-aura--visible");
    document.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("blur", hide);
    return () => {
      document.removeEventListener("pointermove", handleMove);
      window.removeEventListener("blur", hide);
      cancelAnimationFrame(frame);
    };
  }, [scopeSelector, interactiveSelector]);

  return (
    <div ref={wrapperRef} className={`rw-cursor-aura ${className}`} aria-hidden="true">
      <div className="rw-cursor-aura__trail" ref={trailRef}><i /></div>
      <div className="rw-cursor-aura__halo" ref={haloRef}><i /></div>
      <div className="rw-cursor-aura__ring" ref={ringRef}><i /></div>
    </div>
  );
}
