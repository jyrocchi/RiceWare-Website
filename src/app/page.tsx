import { HomeHero, ProjectTechnologyStack, HomeStatement, AboutSection, ProcessSteps, ProjectShowcase, ClosingCTA } from "@/components/home-sections";
import { ServicesBento } from "@/components/services-bento";

export default function Home() {
  return <main id="contenido"><HomeHero /><ProjectTechnologyStack /><HomeStatement /><AboutSection /><ServicesBento /><ProcessSteps /><ProjectShowcase /><ClosingCTA /></main>;
}
