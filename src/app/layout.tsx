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
import { siteOrigin } from "@/lib/seo";

export const metadata: Metadata = {
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  metadataBase: new URL(siteOrigin),
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#050506", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-CL"><body><a className="skip-link" href="#contenido">Saltar al contenido</a><AhaCardRainBackground /><AhaNavigationProvider><SiteHeader />{children}<Footer /></AhaNavigationProvider><GlobalTextScramble /><CursorAura /></body></html>;
}
