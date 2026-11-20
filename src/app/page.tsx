import type { Metadata } from "next";
import { HomeHero, ProjectTechnologyStack, HomeStatement, AboutSection, ProcessSteps, ProjectShowcase, ClosingCTA } from "@/components/home-sections";
import { ServicesBento } from "@/components/services-bento";
import { openGraphDefaults, siteOrigin } from "@/lib/seo";
import { site } from "@/lib/site";

const title = "Desarrollo web y aplicaciones en el Maule";
const homeUrl = new URL("/", siteOrigin).href;

export const metadata: Metadata = {
  title,
  description: site.description,
  alternates: { canonical: homeUrl },
  openGraph: { ...openGraphDefaults, title: `${title} | ${site.name}`, description: site.description, url: homeUrl },
};

const siteData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: homeUrl,
};

export default function Home() {
  return <main id="contenido"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteData).replace(/</g, "\\u003c") }} /><HomeHero /><ProjectTechnologyStack /><HomeStatement /><AboutSection /><ServicesBento /><ProcessSteps /><ProjectShowcase /><ClosingCTA /></main>;
}
