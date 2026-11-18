import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { AhaCardRainBackground } from "@/components/background/aha-card-rain-background";
import { CursorAura } from "@/components/CursorAura";
import { GlobalTextScramble } from "@/components/GlobalTextScramble";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";
import { AhaNavigationProvider } from "@/components/aha-navigation/aha-navigation-provider";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: "RiceWare.AI — De tu idea a una solución web", template: "%s | RiceWare.AI" },
  description: site.description,
  ...(process.env.NEXT_PUBLIC_SITE_URL ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL) } : {}),
  openGraph: { title: "RiceWare.AI — Soluciones web con IA", description: site.description, type: "website", locale: "es_ES", siteName: site.name },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#050506", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body><a className="skip-link" href="#contenido">Saltar al contenido</a><AhaCardRainBackground /><AhaNavigationProvider><SiteHeader />{children}<Footer /></AhaNavigationProvider><GlobalTextScramble /><CursorAura /></body></html>;
}
