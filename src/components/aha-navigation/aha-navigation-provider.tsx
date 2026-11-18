"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ahaDestinations } from "./aha-cards";
import { useAhaNavigation } from "./use-aha-navigation";

const AhaNavigationContext = createContext<{
  currentHref: string | null;
} & ReturnType<typeof useAhaNavigation> | null>(null);

export function AhaNavigationProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [activeHomeHref, setActiveHomeHref] = useState("/");

  useEffect(() => {
    if (pathname !== "/") return;

    const header = document.querySelector(".site-header");
    let frame = 0;
    const updateActiveSection = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const activationPoint = (header?.getBoundingClientRect().height ?? 0) + Math.min(window.innerHeight * 0.3, 240);
        let currentHref: string = "/";
        for (const { href, sectionId } of ahaDestinations) {
          const section = sectionId && document.getElementById(sectionId);
          if (!section) continue;
          if (section.getBoundingClientRect().top > activationPoint) break;
          currentHref = href;
        }
        setActiveHomeHref(currentHref);
      });
    };

    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    window.addEventListener("hashchange", updateActiveSection);
    window.addEventListener("popstate", updateActiveSection);
    updateActiveSection();
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
      window.removeEventListener("hashchange", updateActiveSection);
      window.removeEventListener("popstate", updateActiveSection);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  const currentHref = pathname === "/contacto" ? "/contacto" : pathname === "/" ? activeHomeHref : null;
  const navigation = useAhaNavigation(currentHref, setActiveHomeHref);
  return <AhaNavigationContext.Provider value={{ currentHref, ...navigation }}>{children}</AhaNavigationContext.Provider>;
}

export function useAhaNavigationContext() {
  const context = useContext(AhaNavigationContext);
  if (!context) throw new Error("Aha links require AhaNavigationProvider");
  return context;
}
