import styles from "./aha-card-transition.module.css";

export const ahaTransitionTiming = {
  launch: 750,
  hold: 100,
  zoom: 400,
  cover: 180,
  reveal: 220,
};

// Mount at body level so the overlay is independent of both route segments and header stacking.
export function playAhaCard(image: HTMLImageElement, originX: number, signal: AbortSignal, timing = ahaTransitionTiming) {
  const overlay = document.createElement("div");
  const cover = document.createElement("div");
  const card = document.createElement("div");
  const glow = document.createElement("div");
  const glint = document.createElement("div");
  const sweep = document.createElement("span");
  const animations: Animation[] = [];
  const preventScroll = (event: WheelEvent) => event.preventDefault();
  const dispose = () => {
    signal.removeEventListener("abort", dispose);
    overlay.removeEventListener("wheel", preventScroll);
    overlay.remove();
    for (const animation of animations) animation.cancel();
  };

  overlay.className = styles.overlay;
  overlay.dataset.ahaTransition = "";
  overlay.setAttribute("aria-hidden", "true");
  cover.className = styles.cover;
  cover.dataset.ahaCover = "";
  card.className = styles.card;
  glow.className = styles.glow;
  glint.className = styles.glint;
  glint.append(sweep);
  card.append(image, glow, glint);
  overlay.append(cover, card);
  overlay.addEventListener("wheel", preventScroll, { passive: false });
  signal.addEventListener("abort", dispose, { once: true });
  document.body.append(overlay);

  function animate(element: HTMLElement, frames: Keyframe[], duration: number) {
    const animation = element.animate(frames, { duration, fill: "both" });
    animations.push(animation);
    // Cancellation on history navigation or unmount is an expected exit.
    return animation.finished.catch(() => undefined);
  }

  try {
    const { width, height } = overlay.getBoundingClientRect();
    const { offsetWidth: cardWidth, offsetHeight: cardHeight } = card;
    const factor = Math.max(width / cardWidth, height / cardHeight) * 1.22;
    const x = Math.min(width - cardWidth / 2, Math.max(cardWidth / 2, originX)) - width / 2;
    const pose = (x: number, y: number, rx: number, ry: number, rz: number, scale: number, z = 0) =>
      `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`;
    const zoomStart = timing.launch + timing.hold;
    const coverStart = zoomStart + timing.zoom;
    const coverEnd = coverStart + timing.cover;
    const at = (ms: number) => ms / coverEnd;
    const centered = pose(0, 0, 0, 0, 0, 1);

    const cardExit = animate(card, [
      { transform: pose(x, -height / 2 - cardHeight * .85, 42, -57, -22, 1), opacity: 1, easing: "cubic-bezier(.45, 0, .3, 1)" },
      // One interpolation lands all three axes and both coordinates. Hold that exact pose.
      { offset: at(timing.launch), transform: centered },
      { offset: at(zoomStart), transform: centered, easing: "cubic-bezier(.46, 0, .78, .55)" },
      { offset: at(coverStart), opacity: 1, easing: "ease-in-out" },
      { transform: pose(0, 0, 0, 0, 0, factor, 120), opacity: 0 },
    ], coverEnd);

    // Change stacking while the card is centered and the shield is still transparent.
    animate(overlay, [
      { zIndex: "var(--aha-launch-layer)", easing: "steps(1, end)" },
      { zIndex: "var(--aha-cover-layer)" },
    ], zoomStart);

    const shield = animate(cover, [
      { opacity: 0 },
      { offset: at(zoomStart), opacity: 0 },
      { offset: at(coverStart), opacity: .46, easing: "ease-in-out" },
      { opacity: 1 },
    ], coverEnd);

    animate(glow, [
      { opacity: 0 }, { offset: at(timing.launch), opacity: .18 }, { offset: at(zoomStart), opacity: .18 },
      { offset: at(coverStart), opacity: .86 }, { opacity: 0 },
    ], coverEnd);
    animate(glint, [
      { opacity: 0 }, { offset: at(zoomStart), opacity: 0 },
      { offset: at(zoomStart + timing.zoom * .35), opacity: .65 },
      { offset: at(coverStart), opacity: 0 }, { opacity: 0 },
    ], coverEnd);
    animate(sweep, [
      { transform: "translate3d(-105%, 0, 0)" },
      { offset: zoomStart / coverStart, transform: "translate3d(-105%, 0, 0)", easing: "ease-in-out" },
      { transform: "translate3d(113%, 0, 0)" },
    ], coverStart);

    return {
      covered: Promise.all([cardExit, shield]),
      async reveal() {
        if (!signal.aborted) await animate(overlay, [{ opacity: 1, easing: "ease-in-out" }, { opacity: 0 }], timing.reveal);
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
