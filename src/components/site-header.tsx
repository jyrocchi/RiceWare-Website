"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "./ui";
import { ScrambleHover } from "./ScrambleHover";
import { ahaCards as links } from "./aha-navigation/aha-cards";
import { AhaLink } from "./aha-navigation/aha-link";
import { useAhaNavigationContext } from "./aha-navigation/aha-navigation-provider";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { currentHref } = useAhaNavigationContext();
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); document.getElementById("menu-toggle")?.focus(); } };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const activeNavHref = currentHref === "/#proceso" ? "/#servicios" : currentHref;
  const ariaCurrent = (href: string) => activeNavHref === href ? href === "/contacto" ? "page" : "location" : undefined;
  return <header className="site-header">
    <div className="site-header-inner wrap">
      <Brand />
      <nav aria-label="Navegación principal" className="desktop-nav capsule-nav">{links.map((link) => <AhaLink key={link.label} href={link.href} aria-current={ariaCurrent(link.href)}><ScrambleHover withinControl>{link.label}</ScrambleHover></AhaLink>)}</nav>
      <AhaLink href="/contacto" className="header-cta"><ScrambleHover withinControl>Iniciar proyecto</ScrambleHover><ArrowUpRight size={14} aria-hidden="true" /></AhaLink>
      <button id="menu-toggle" className="menu-toggle" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? "Cerrar" : "Menú"}{open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}</button>
    </div>
    {open && <nav id="mobile-nav" className="mobile-nav" aria-label="Navegación móvil">{links.map((link, index) => <AhaLink key={link.label} href={link.href} aria-current={ariaCurrent(link.href)} closeMenu={() => setOpen(false)}><span>0{index + 1}</span><ScrambleHover withinControl>{link.label}</ScrambleHover><ArrowUpRight size={22} aria-hidden="true" /></AhaLink>)}<p>De una buena pregunta<br />a una solución a tu medida.</p></nav>}
  </header>;
}
