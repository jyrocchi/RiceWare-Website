import { AhaLink } from "./aha-navigation/aha-link";
import { ArrowUpRight, Asterisk } from "lucide-react";
import type { ReactNode } from "react";
import { JellyfishVideo } from "./jellyfish-video";
import { ScrambleHover } from "./ScrambleHover";
import { site } from "@/lib/site";

export function Brand({ footer = false }: { footer?: boolean }) {
  return <AhaLink className={`brand${footer ? " brand-footer" : ""}`} href="/" aria-label={`${site.name} — Inicio`}><Asterisk aria-hidden="true" strokeWidth={2.5} /><span>{site.name}</span></AhaLink>;
}

export function ActionLink({ href, children, secondary = false, className = "" }: { href: string; children: ReactNode; secondary?: boolean; className?: string }) {
  return <AhaLink href={href} className={`button ${secondary ? "button-secondary" : "button-primary"} ${className}`}>{typeof children === "string" ? <ScrambleHover withinControl>{children}</ScrambleHover> : children}<ArrowUpRight size={16} aria-hidden="true" /></AhaLink>;
}

export function HeroJellyfish({ className = "" }: { className?: string }) {
  return <JellyfishVideo className={className} />;
}

export function DotLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`dot-label ${className}`}><span className="status-dot" />{children}</span>;
}
