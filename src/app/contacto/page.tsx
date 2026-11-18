import type { Metadata } from "next";
import { HeroJellyfish } from "@/components/ui";
import { RequirementsWizard } from "@/components/requirements-wizard";
import { isLeadDeliveryConfigured } from "@/lib/lead-config";

export const metadata: Metadata = { title: "Definamos tu proyecto", description: "Cuéntanos tu idea y define los objetivos y funcionalidades de tu proyecto web con el asistente de RiceWare.AI." };
export const dynamic = "force-dynamic";

export default function ContactPage() {
  return <main id="contenido" className="contact-page wrap"><div className="contact-intro"><h1>Hablemos de tu<br />próxima <span>gran idea.</span></h1><p>No necesitas tener todas las respuestas.<br />Empecemos por lo que tienes en mente.</p><HeroJellyfish className="contact-jellyfish" /><div className="contact-aside"><span className="status-dot" /><p>Tú pones la idea.<br /><strong>Juntos definimos el siguiente paso.</strong></p></div></div><RequirementsWizard sendingEnabled={isLeadDeliveryConfigured()} /></main>;
}
