import { AhaLink } from "./aha-navigation/aha-link";
import { Brand } from "./ui";
import { ScrambleHover } from "./ScrambleHover";
import { site } from "@/lib/site";

export function Footer() {
  return <footer className="site-footer wrap">
    <div className="footer-top"><Brand footer /><p>Entender primero.<br />Construir con propósito.</p><nav aria-label="Navegación del pie"><AhaLink href="/#servicios"><ScrambleHover withinControl>Servicios</ScrambleHover></AhaLink><AhaLink href="/#proceso"><ScrambleHover withinControl>Proceso</ScrambleHover></AhaLink><AhaLink href="/#proyectos"><ScrambleHover withinControl>Proyectos</ScrambleHover></AhaLink><AhaLink href="/contacto"><ScrambleHover withinControl>Contacto</ScrambleHover></AhaLink></nav></div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} {site.name}</span><div className="legal-links"><details id="privacidad"><summary>Privacidad</summary><div className="legal-content"><h2>Sobre tus datos</h2><p>El asistente conserva tu borrador en esta pestaña mediante almacenamiento de sesión. Puedes eliminarlo con «Borrar borrador». Copiar o descargar el resumen no envía tus datos.</p><p>Si el envío está habilitado, las respuestas se guardan en Supabase y se usa Resend para enviar el resumen por correo al equipo de {site.name}, que lo utiliza para atender la solicitud. No se usan para publicidad. Antes de habilitarlo en producción, el responsable debe publicar su identidad, contacto, plazo de conservación y procedimiento para ejercer derechos.</p></div></details><details><summary>Información del sitio</summary><div className="legal-content"><h2>Información del sitio</h2><p>Los proyectos identificados como conceptos son demostraciones de diseño, no trabajos de clientes. El asistente utiliza preguntas basadas en reglas; no realiza análisis con IA ni genera una cotización automática.</p></div></details></div><span className="footer-note"><span className="status-dot" />Diseño, código y buenas preguntas.</span></div>
  </footer>;
}
