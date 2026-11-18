import { ActionLink } from "@/components/ui";
export default function NotFound() {
  return <main id="contenido" className="not-found wrap"><span className="red-text">404 / Página no encontrada</span><h1>Esta ruta todavía<br />no lleva a tu idea.</h1><ActionLink href="/">Volver al inicio</ActionLink></main>;
}
