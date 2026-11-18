import { ahaCards, type AhaDestination } from "./aha-cards";
import { createAnimationAssetManager } from "./animationAssetManager";

const assets = createAnimationAssetManager(ahaCards.flatMap(({ image, fallback }) => image === fallback
  ? [{ src: image, large: false }]
  : [{ src: image, large: true }, { src: fallback, large: false }]));

function connection() {
  return (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string; downlink?: number }; }).connection;
}

export function allowsSpeculation() {
  const network = connection();
  return !network?.saveData && (network?.downlink ?? Infinity) > 2 &&
    !["slow-2g", "2g", "3g"].includes(network?.effectiveType ?? "");
}

function useFullSize() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return allowsSpeculation() && (memory === undefined || memory > 4) &&
    !window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;
}

export function canAnimateCards() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    typeof Element.prototype.animate === "function";
}

export function readyCard(destination: AhaDestination) {
  return (useFullSize() && assets.ready(destination.image)) || assets.ready(destination.fallback);
}

export function prepareCard(destination: AhaDestination, priority: 1 | 2) {
  const light = assets.prepare(destination.fallback, priority);
  if (!useFullSize() || destination.image === destination.fallback) return light;
  const pending = assets.pendingDecode(destination.image);
  // A cold click promotes the download, but doesn't start an expensive new HD decode on the launch path.
  if (priority === 2 && !pending) {
    void assets.download(destination.image, priority);
    return light;
  }
  const full = assets.prepare(destination.image, priority);
  // When neither is ready, use whichever completes first **successfully**.
  return new Promise<HTMLImageElement | null>((resolve) => {
    let unavailable = 0;
    const done = (image: HTMLImageElement | null) => {
      if (image || ++unavailable === 2) resolve(image);
    };
    void light.then(done);
    void full.then(done);
  });
}

export function waitForCard(preparing: Promise<HTMLImageElement | null>, signal: AbortSignal) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const stop = () => finish(null);
    const timer = window.setTimeout(stop, 110);
    function finish(image: HTMLImageElement | null) {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      resolve(image);
    }
    if (signal.aborted) stop();
    else {
      signal.addEventListener("abort", stop, { once: true });
      void preparing.then(finish, stop);
    }
  });
}

export function scheduleAhaWarmup(prefetchRoute: () => void, navigating: () => boolean) {
  const [home, about, services, projects, contact] = ahaCards;
  const order = [services, projects, about, home];
  const tasks: (() => void | Promise<unknown>)[] = [
    () => { if (canAnimateCards()) return assets.prepare(contact.image); },
    prefetchRoute,
    ...order.map(({ fallback }) => () => { if (canAnimateCards()) return assets.prepare(fallback); }),
    () => { if (canAnimateCards() && useFullSize()) return assets.prepare(services.image); },
    ...order.slice(1).map(({ image }) => () => { if (canAnimateCards() && useFullSize()) return assets.download(image); }),
  ];
  let timer: number | undefined;
  let idle: number | undefined;
  let stopped = false;
  let index = 0;
  const next = () => {
    if (stopped || index >= tasks.length || !allowsSpeculation()) return;
    // Yield between jobs and after load; don't queue a batch of fetches in the first frame.
    timer = window.setTimeout(() => {
      const run = async () => {
        if (stopped || !allowsSpeculation()) return;
        if (!document.hidden && !navigating()) {
          try { await tasks[index++](); } catch { /* Warmup is optional. */ }
        }
        next();
      };
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(() => { void run(); });
      } else void run();
    }, document.hidden ? 1_000 : 200);
  };
  if (document.readyState === "complete") next();
  else window.addEventListener("load", next, { once: true });
  return () => {
    stopped = true;
    window.removeEventListener("load", next);
    window.clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback(idle);
  };
}
