import { AhaLink } from "./aha-navigation/aha-link";
import { ArrowDown, ArrowRight, ArrowUpRight, Asterisk, Check, Layers3, ListChecks, MapPin, Orbit, ScanLine, Sparkles, Workflow } from "lucide-react";
import { ActionLink, DotLabel, HeroJellyfish } from "./ui";
import { LogoMarquee } from "./logo-marquee";
import { brandMarquee } from "@/lib/brands";
import { site } from "@/lib/site";
import { ProjectCarousel } from "./project-carousel";
import { ScrambleHover } from "./ScrambleHover";

function BenefitCard({ title, description, icon: Icon }: { title: string; description: string; icon: typeof Check }) {
  return <div className="benefit-card"><Icon size={17} aria-hidden="true" /><h2>{title}</h2><p>{description}</p></div>;
}

function FloatingInfoCard({ secondary = false }: { secondary?: boolean }) {
  if (secondary) return <div className="floating-info floating-info-secondary"><div className="card-top"><span>Hecho para tu negocio</span></div><h2>Tu idea.<br />Su propia solución.</h2><div className="capability-grid"><span><Layers3 size={13} />Web apps</span><span><ScanLine size={13} />Diseño UX</span><span><Workflow size={13} />Integraciones</span><span><Sparkles size={13} />IA aplicada</span></div><AhaLink href="/contacto" className="mini-cta"><ScrambleHover withinControl>Hablemos</ScrambleHover><ArrowUpRight size={13} aria-hidden="true" /></AhaLink></div>;
  return <div className="floating-info floating-info-primary"><div className="card-top"><span>{site.name}</span><span>01 / 04</span></div><HeroJellyfish className="card-jelly" /><div className="card-info-title"><span className="status-dot" /><h2>Requerimientos<br />claros.</h2><p>El comienzo de una buena solución.</p></div></div>;
}

export function HomeHero() {
  return <section className="home-hero" id="inicio" aria-labelledby="hero-title">
    <div className="hero-ambient" aria-hidden="true"><img src="/assets/bg-neural-grid.svg" alt="" width="1440" height="900" /></div>
    <div className="hero-stage wrap">
      <div className="hero-copy"><DotLabel><MapPin size={12} aria-hidden="true" />Molina, Región del Maule, Chile</DotLabel>
        <h1 id="hero-title"><span><ScrambleHover>Soluciones web</ScrambleHover></span><span>con IA, desde el</span><span>levantamiento</span><span>de <em><ScrambleHover base="red">requisitos</ScrambleHover></em></span></h1>
        <p className="hero-description">Te acompañamos desde las primeras preguntas y el diseño hasta el desarrollo de tu solución web con IA.</p>
        <div className="hero-actions"><ActionLink href="#servicios" secondary>Explorar servicios</ActionLink><ActionLink href="/contacto">Solicitar diagnóstico</ActionLink></div>
      </div>
      <HeroJellyfish className="hero-jellyfish" />
      <div className="hero-disciplines" aria-hidden="true"><span>Ideas que se</span><span>convierten en productos.</span><strong>Estrategia</strong><strong>Diseño & desarrollo</strong><strong>Inteligencia artificial</strong></div>
      <div className="hero-benefits"><BenefitCard title="Claridad desde el inicio" description="Las preguntas correctas." icon={ScanLine} /><BenefitCard title="Menos retrabajo" description="Decisiones con contexto." icon={Workflow} /><BenefitCard title="Alcance definido" description="Un objetivo compartido." icon={ListChecks} /></div>
      <div className="floating-cards"><FloatingInfoCard /><FloatingInfoCard secondary /></div>
      <AhaLink className="hero-scroll" href="#nosotros"><span>Hay más por descubrir</span><ArrowDown size={14} aria-hidden="true" /></AhaLink>
    </div>
  </section>;
}

export function ProjectTechnologyStack() {
  return <LogoMarquee {...brandMarquee} />;
}

export function HomeStatement() {
  return <section className="hero-statement wrap" id="nosotros" aria-label={`Sobre ${site.name}`}>
    <h2>Desde Molina, en la Región del Maule, desarrollamos sitios web, aplicaciones nativas e integraciones con IA. Partimos de <span>requisitos bien definidos</span> para construir lo que tu negocio necesita.</h2>
  </section>;
}

export function AboutSection() {
  return <section className="about-section wrap" aria-labelledby="about-title"><div className="about-main"><h2 id="about-title">Tu proyecto empieza<br />con buenas preguntas.</h2><ActionLink href="/contacto" secondary>Definir mi proyecto</ActionLink><div className="about-schematic" aria-hidden="true"><span>Tu idea</span><i /><span><Asterisk size={26} />{site.name}</span><i /><span>Tu solución</span></div></div><div className="about-detail"><Orbit size={32} strokeWidth={1} aria-hidden="true" /><h3>Entendemos el problema.<br /><span>Después escribimos el código.</span></h3><p>Escuchamos lo que necesitas, identificamos las prioridades y conectamos cada decisión de diseño con un objetivo de tu negocio.</p><AhaLink href="#proceso" className="text-link">Así trabajamos<ArrowUpRight size={17} aria-hidden="true" /></AhaLink></div></section>;
}

const steps = [
  ["Cuéntanos", "Tu idea, tu negocio y lo que quieres conseguir. Empezamos por escucharte."],
  ["Profundizamos", "Exploramos usuarios, funcionalidades y las herramientas que ya utilizas."],
  ["Definimos", "Organizamos requisitos, prioridades y alcance en una base compartida."],
  ["Proponemos", "Trazamos una solución y los siguientes pasos, con el contexto sobre la mesa."],
];

export function ProcessSteps() {
  return <section className="process-section wrap" id="proceso" aria-labelledby="process-title"><div className="section-heading"><h2 id="process-title"><ScrambleHover>Una idea clara.</ScrambleHover><br /><span>Un proceso compartido.</span></h2><p>Antes de construir, nos aseguramos<br />de estar resolviendo lo correcto.</p></div><ol className="process-steps">{steps.map(([title, text], index) => <li key={title}><div className="step-line"><span>0{index + 1}</span>{index === 3 ? <Check size={19} aria-hidden="true" /> : <ArrowRight size={19} aria-hidden="true" />}</div><h3>{title}</h3><p>{text}</p></li>)}</ol></section>;
}

export function ProjectShowcase() {
  return <ProjectCarousel />;
}

export function ClosingCTA() {
  return <section className="closing-cta wrap" aria-labelledby="closing-title"><div className="closing-top"><span className="closing-mark" aria-hidden="true"><Asterisk strokeWidth={.6} /></span></div><h2 id="closing-title">Tu próximo sitio web<br />comienza con<br /><span><ScrambleHover base="red">una idea clara.</ScrambleHover></span></h2><div className="closing-bottom"><p>Trae tus preguntas.<br />Démosle forma al proyecto.</p><ActionLink href="/contacto">Definir mi proyecto</ActionLink></div></section>;
}
