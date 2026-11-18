"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { AhaLink } from "./aha-navigation/aha-link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Asterisk, Check, Layers3, Pause, Play } from "lucide-react";
import { showcaseProjects } from "@/lib/projects";

const ROTATION_INTERVAL_MS = 5000;

function ConceptPreview() {
  return (
    <div className="project-interface" role="img" aria-label="Concepto de interfaz RiceSpace: requisitos de un sitio corporativo, con catálogo, reservas y panel de gestión">
      <div className="mock-toolbar"><Asterisk size={16} /><span>RiceSpace</span><i /><span className="mock-status">Vista de concepto</span></div>
      <div className="mock-body">
        <div className="mock-sidebar"><span>Tu espacio</span><b><Layers3 size={13} />Proyectos</b><span>Requisitos</span><span>Documentos</span><span>Actividad</span></div>
        <div className="mock-workspace">
          <div className="mock-breadcrumb">Proyectos / Sitio corporativo</div>
          <h4>De la idea al alcance.</h4><p>Todo el proyecto, en el mismo lugar.</p>
          <div className="mock-tabs"><span>Requisitos</span><span>Decisiones</span><span>Archivos</span></div>
          {["Catálogo de servicios", "Flujo de reservas", "Panel de gestión"].map((label, index) => <div className="mock-task" key={label}><span className="mock-checkbox"><Check size={9} /></span><span>{label}</span><small>{index === 2 ? "Por definir" : "Definido"}</small></div>)}
        </div>
      </div>
    </div>
  );
}

export function ProjectCarousel() {
  const [active, setActive] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const id = useId();
  const project = showcaseProjects[active];
  const isPaused = !motionAllowed || manualPaused;
  const move = (direction: number) => setActive((index) => (index + direction + showcaseProjects.length) % showcaseProjects.length);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionAllowed(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  function handleTimerEnd() {
    if (!isPaused) move(1);
  }
  function toggleRotation() {
    setManualPaused((paused) => !paused);
  }
  function handleKeyboard(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
    if (event.key === "Home") { event.preventDefault(); setActive(0); }
    if (event.key === "End") { event.preventDefault(); setActive(showcaseProjects.length - 1); }
  }

  return (
    <section className="projects-section wrap" id="proyectos" aria-labelledby="projects-title">
      <div className="section-heading"><h2 id="projects-title">De los requisitos<br /><span>a proyectos reales.</span></h2><p>Aplicaciones web y nativas, con su propio enfoque.<br />Explora los proyectos y un concepto de interfaz.</p></div>
      <article
        className="project-showcase"
        data-project={project.id}
        data-tone={project.tone}
        data-rotation-paused={isPaused}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Portfolio de proyectos"
        onKeyDown={handleKeyboard}
      >
        <div id={`${id}-slide`} className="project-stage" key={project.id} role="group" aria-roledescription="diapositiva" aria-label={`${active + 1} de ${showcaseProjects.length}: ${project.name}`}>
          <div className="project-description">
            <span className="project-concept">{project.kind} / {String(active + 1).padStart(3, "0")}</span>
            <h3>{project.title.map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</h3>
            <p>{project.description}</p>
            <AhaLink className="text-link" href="/contacto">Crear algo así<ArrowUpRight size={16} aria-hidden="true" /></AhaLink>
          </div>
          {project.image ? (
            <div className="project-preview">
              <Image src={project.image.src} alt={project.image.alt} width={project.image.width} height={project.image.height} sizes="(max-width: 699px) 85vw, (max-width: 999px) 50vw, 640px" loading="eager" />
            </div>
          ) : <ConceptPreview />}
        </div>
        <div className="project-caption">
          <div className="project-identity">
            <div className="project-dots" role="group" aria-label="Seleccionar proyecto">
              {showcaseProjects.map((item, index) => <button key={item.id} type="button" aria-label={`Mostrar ${item.name}`} aria-pressed={index === active} aria-controls={`${id}-slide`} onClick={() => setActive(index)}><span /></button>)}
            </div>
            <h3>{project.name}<br /><span>{project.subtitle}</span></h3>
          </div>
          <div><span>Enfoque</span><p>{project.focus}</p></div>
          <div><span>Servicios</span><p>{project.services}</p></div>
          <div className="project-arrows">
            <span className="project-counter">{String(active + 1).padStart(2, "0")} / {String(showcaseProjects.length).padStart(2, "0")}</span>
            <div className="project-arrow-buttons">
              {motionAllowed && <button className="project-rotation-toggle" type="button" onClick={toggleRotation} aria-label={manualPaused ? "Reanudar rotación de proyectos" : "Pausar rotación de proyectos"} aria-pressed={manualPaused}>{manualPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}</button>}
              <button type="button" onClick={() => move(-1)} aria-label="Proyecto anterior"><ArrowLeft size={18} aria-hidden="true" /></button>
              <button type="button" onClick={() => move(1)} aria-label="Proyecto siguiente"><ArrowRight size={18} aria-hidden="true" /></button>
            </div>
          </div>
        </div>
        {motionAllowed && <div className="project-timer" aria-hidden="true">
          <span key={project.id} className="project-timer-fill" style={{ animationPlayState: isPaused ? "paused" : "running" }} onAnimationEnd={handleTimerEnd} />
        </div>}
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{project.name}. {project.kind}. Proyecto {active + 1} de {showcaseProjects.length}.</p>
      </article>
    </section>
  );
}
