"use client";

import { useState } from "react";
import { ArrowUpRight, CornerDownRight, ScanLine } from "lucide-react";
import { AhaLink } from "./aha-navigation/aha-link";

const services = [
  { title: "Estrategia, requisitos y solución con IA", text: "Convertimos las necesidades de tu negocio en un alcance claro, una arquitectura y un plan de desarrollo.", chips: ["Descubrimiento", "Arquitectura", "Prototipo", "Desarrollo"], index: "01" },
  { title: "Diseño UI/UX", text: "Diseñamos recorridos, interfaces y prototipos para que cada pantalla responda a una necesidad real.", chips: ["Investigación", "Flujos", "Diseño visual", "Prototipos"], index: "02" },
  { title: "Desarrollo web", text: "Construimos sitios y aplicaciones responsive, con atención a la accesibilidad, el rendimiento y su mantenimiento.", chips: ["Sitios web", "E-commerce", "Web apps", "Responsive"], index: "03" },
  { title: "Integraciones e IA", text: "Conectamos tus herramientas e incorporamos IA donde resuelva una tarea concreta, con datos y límites definidos.", chips: ["Automatización", "APIs", "Asistentes", "Integraciones"], index: "04" },
];

export function ServicesBento() {
  const [selected, setSelected] = useState(0);
  return <section className="services-section wrap" id="servicios" aria-labelledby="services-title">
    <div className="services-intro"><h2 id="services-title">Soluciones web<br />de principio a fin<span className="red-period">.</span></h2><p>Unimos estrategia, diseño y desarrollo.<br />Con tus requisitos como punto de partida.</p><div className="service-art" aria-hidden="true"><img src="/assets/flow-ribbons.svg" width="280" height="160" alt="" /><span>De la idea<br />a lo que sigue.</span><ScanLine size={24} /></div><AhaLink className="text-link" href="/contacto">Cuéntanos tu proyecto<ArrowUpRight size={16} aria-hidden="true" /></AhaLink></div>
    <div className="service-accordion">{services.map((service, index) => <div className={`service-item ${selected === index ? "is-open" : ""}`} key={service.index}>
      <h3><button id={`service-${index}`} aria-expanded={selected === index} aria-controls={`service-panel-${index}`} onClick={() => setSelected(index)}><span>{service.title}</span><span className="service-number">/{service.index}</span><ArrowUpRight size={20} aria-hidden="true" /></button></h3>
      <div id={`service-panel-${index}`} role="region" aria-labelledby={`service-${index}`} hidden={selected !== index}><p>{service.text}</p><div className="service-chips">{service.chips.map((chip) => <span key={chip}>{chip}</span>)}</div><CornerDownRight size={20} className="service-corner" aria-hidden="true" /></div>
    </div>)}</div>
  </section>;
}
