"use client";

import type { MouseEvent } from "react";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { PrefetchKind } from "next/dist/client/components/router-reducer/router-reducer-types";
import type { AhaDestination } from "./aha-cards";
import { playAhaCard } from "./aha-card-transition";
import { allowsSpeculation, canAnimateCards, prepareCard, readyCard, scheduleAhaWarmup, waitForCard } from "./aha-animation-warmup";

function destinationElement(destination: AhaDestination, path: string) {
  if (window.location.pathname !== path) return null;
  return destination.sectionId
    ? document.getElementById(destination.sectionId)
    : document.querySelector<HTMLElement>("main.contact-page");
}

function waitForDestination(destination: AhaDestination, path: string, signal: AbortSignal) {
  return new Promise<HTMLElement | null>((resolve) => {
    const check = () => {
      const element = destinationElement(destination, path);
      if (element) finish(element);
    };
    const abort = () => finish(null);
    const observer = new MutationObserver(check);
    const timeout = window.setTimeout(abort, 10_000);
    function finish(element: HTMLElement | null) {
      observer.disconnect();
      window.clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      resolve(element);
    }
    signal.addEventListener("abort", abort, { once: true });
    observer.observe(document.body, { childList: true, subtree: true });
    if (signal.aborted) abort();
    else check();
  });
}

export function useAhaNavigation(currentHref: string | null, setActiveHomeHref: (href: string) => void) {
  const router = useRouter();
  const inFlight = useRef<AbortController | null>(null);
  const prefetched = useRef(new Set<string>());
  const hoverTimer = useRef<number | undefined>(undefined);

  function prefetchPath(path: string) {
    if (!allowsSpeculation() || window.location.pathname === path || prefetched.current.has(path)) return;
    prefetched.current.add(path);
    try {
      router.prefetch(path, { kind: PrefetchKind.FULL, onInvalidate: () => prefetched.current.delete(path) });
    } catch {
      prefetched.current.delete(path);
    }
  }

  useEffect(() => {
    const stopWarmup = scheduleAhaWarmup(() => prefetchPath(window.location.pathname === "/contacto" ? "/" : "/contacto"), () => !!inFlight.current);
    const cancel = () => {
      window.clearTimeout(hoverTimer.current);
      inFlight.current?.abort();
    };
    window.addEventListener("popstate", cancel);
    window.addEventListener("pagehide", cancel);
    return () => {
      stopWarmup();
      cancel();
      window.removeEventListener("popstate", cancel);
      window.removeEventListener("pagehide", cancel);
    };
  // The effect lives in the root layout and runs independently of the active anchor.
  }, [router]);

  function prepareIntent(destination: AhaDestination, intent: "hover" | "focus" | "touch" | "leave") {
    window.clearTimeout(hoverTimer.current);
    if (intent === "leave" || inFlight.current || destination.href === currentHref || !allowsSpeculation()) return;
    const prepare = () => {
      if (inFlight.current) return;
      prefetchPath(destination.sectionId ? "/" : "/contacto");
      if (canAnimateCards()) void prepareCard(destination, 1);
    };
    if (intent === "hover") hoverTimer.current = window.setTimeout(prepare, 65);
    else prepare();
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>, destination: AhaDestination, closeMenu?: () => void) {
    const link = event.currentTarget;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        (link.target && link.target !== "_self") || link.hasAttribute("download")) return;

    event.preventDefault();
    if (inFlight.current) return;
    window.clearTimeout(hoverTimer.current);
    const controller = new AbortController();
    const { signal } = controller;
    inFlight.current = controller;

    const bounds = link.getBoundingClientRect();
    const originX = bounds.left + bounds.width / 2;
    const url = new URL(link.href);
    const initialPath = window.location.pathname;
    const keyboard = event.detail === 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const shouldAnimate = currentHref !== destination.href && !keyboard && canAnimateCards();

    void (async () => {
      let transition: ReturnType<typeof playAhaCard> | undefined;
      try {
        if (shouldAnimate) {
          try {
            let image = readyCard(destination);
            const preparing = prepareCard(destination, 2);
            if (!image) image = (await waitForCard(preparing, signal)) ?? undefined;
            if (image && !signal.aborted && !motion.matches) {
              transition = playAhaCard(image, originX, signal);
              // The mobile dropdown would otherwise obscure the card below the header.
              closeMenu?.();
              // Overlap route preparation with the launch. The URL only changes under the cover.
              prefetchPath(url.pathname);
              await transition.covered;
            }
          } catch { /* Proceed directly if the image or animation is unavailable. */ }
        }
        if (signal.aborted) return;
        if (!transition) closeMenu?.();

        let target: HTMLElement | null;
        if (initialPath === url.pathname) {
          target = destinationElement(destination, url.pathname);
          if (target && window.location.hash !== url.hash) {
            // App Router integrates native history; pushState doesn't trigger a smooth anchor scroll.
            window.history.pushState(null, "", url.href);
          }
        } else {
          router.push(destination.href, { scroll: false });
          target = await waitForDestination(destination, url.pathname, signal);
        }
        if (signal.aborted) return;
        if (!target) throw new Error("Navigation destination unavailable");

        if (destination.href === "/" || !destination.sectionId) {
          window.scrollTo({ top: 0, behavior: "instant" });
        } else {
          // scrollIntoView honors the site's responsive sticky-header scroll padding.
          target.scrollIntoView({ block: "start", behavior: "instant" });
        }
        if (destination.sectionId) setActiveHomeHref(destination.href);
        if (keyboard || closeMenu) {
          const hadTabIndex = target.hasAttribute("tabindex");
          if (!hadTabIndex) {
            target.tabIndex = -1;
            target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
          }
          target.focus({ preventScroll: true });
        }
        await transition?.reveal();
      } catch {
        if (!signal.aborted && window.location.href !== url.href) window.location.assign(url.href);
      } finally {
        transition?.dispose();
        if (inFlight.current === controller) inFlight.current = null;
      }
    })();
  }

  return { navigate, prepareIntent };
}
