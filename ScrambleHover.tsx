import { useEffect, useRef } from "react";
import "./ScrambleHover.css";

type ScrambleHoverProps = {
  children: string;
  base?: "white" | "red";
  duration?: number;
  className?: string;
};

/** Accessible, layout-stable character scramble on pointer hover or keyboard focus. */
export function ScrambleHover({
  children,
  base = "white",
  duration = 460,
  className = "",
}: ScrambleHoverProps) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const visualRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const visual = visualRef.current;
    if (!host || !visual) return;

    const original = children;
    const glyphs = Array.from(original);
    const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const interactiveParent = host.closest<HTMLElement>("a,button");
    const focusTarget = interactiveParent ?? host;
    let frameId = 0;

    if (!interactiveParent) host.tabIndex = 0;
    if (interactiveParent && !interactiveParent.hasAttribute("aria-label")) {
      // Preserve the original label as the visible letters scramble.
      interactiveParent.setAttribute("aria-label", original);
    }

    const reset = () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      visual.textContent = original;
      host.classList.remove("rw-scramble--active");
    };

    const play = () => {
      cancelAnimationFrame(frameId);
      host.classList.add("rw-scramble--active");
      if (reduced.matches) {
        visual.textContent = original;
        return;
      }
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        visual.textContent = glyphs
          .map((character, index) => {
            if (!/[\p{L}\p{N}]/u.test(character)) return character;
            const reveal = 0.12 + 0.82 * (index / Math.max(1, glyphs.length - 1));
            return progress >= reveal
              ? character
              : charset[Math.floor(Math.random() * charset.length)];
          })
          .join("");
        if (progress < 1) frameId = requestAnimationFrame(tick);
        else visual.textContent = original;
      };
      frameId = requestAnimationFrame(tick);
    };

    host.addEventListener("pointerenter", play);
    host.addEventListener("pointerleave", reset);
    focusTarget.addEventListener("focus", play);
    focusTarget.addEventListener("blur", reset);
    return () => {
      cancelAnimationFrame(frameId);
      host.removeEventListener("pointerenter", play);
      host.removeEventListener("pointerleave", reset);
      focusTarget.removeEventListener("focus", play);
      focusTarget.removeEventListener("blur", reset);
      if (!interactiveParent) host.removeAttribute("tabindex");
    };
  }, [children, duration]);

  return (
    <span
      ref={hostRef}
      className={`rw-scramble rw-scramble--${base} ${className}`.trim()}
      data-original={children}
      aria-label={children}
      role="text"
    >
      <span ref={visualRef} className="rw-scramble__visible" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}
