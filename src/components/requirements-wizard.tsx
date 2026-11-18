"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCheck, Copy, Download, FileText, Loader2, Pencil, RotateCcw } from "lucide-react";
import { emptyRequirements, featureOptions, formatSummary, projectTypes, requirementsSchema, stepFields, validateStep, type Requirements } from "@/lib/requirements";

const STORAGE_KEY = "riceware-requirements-v1";
const stepTitles = ["Tu proyecto", "Las funcionalidades", "Tu contacto"];
const stepLabels = ["Proyecto", "Funciones", "Contacto"];
const stepDescriptions = ["Primero, pongámosle contexto a tu idea.", "Elige lo que necesitas. Podemos afinarlo después.", "Así podremos continuar la conversación."];
type Errors = Partial<Record<keyof Requirements, string>>;

function Field({ name, label, error, hint, children, optional = false }: { name: string; label: string; error?: string; hint?: string; children: ReactNode; optional?: boolean }) {
  return <div className={`form-field${error ? " field-invalid" : ""}`}><label htmlFor={name}>{label}{optional && <span>Opcional</span>}</label>{children}{hint && <p id={`${name}-hint`} className="field-hint">{hint}</p>}{error && <p id={`${name}-error`} className="field-error">{error}</p>}</div>;
}

export function StepIndicator({ current, review }: { current: number; review: boolean }) {
  const stepCount = stepTitles.length;
  return <div className="wizard-progress">
    <div className="progress-label"><span>Tu idea, cada vez más clara</span><span>{review ? "Resumen" : `Paso 0${current + 1}`} <span className="muted">/ 0{stepCount}</span></span></div>
    <ol aria-label="Progreso del formulario">{stepTitles.map((title, index) =>
      <li key={title} className={index <= current ? "step-active" : ""} aria-current={index === current ? "step" : undefined}>
        <span>{index < current || review ? <Check size={12} aria-hidden="true" /> : `0${index + 1}`}</span>
        <span>{stepLabels[index]}</span>
      </li>
    )}</ol>
    <div className="progress-track" role="progressbar" aria-label="Paso actual" aria-valuemin={1} aria-valuemax={stepCount} aria-valuenow={current + 1} aria-valuetext={review ? "Resumen listo para revisar" : `Paso ${current + 1} de ${stepCount}`}>
      <span style={{ width: `${((current + 1) / stepCount) * 100}%` }} />
    </div>
  </div>;
}

export function RequirementSummary({ data, onEdit }: { data: Requirements; onEdit: (step: number) => void }) {
  const groups = [
    { title: "Tu proyecto", entries: [["Tipo", data.projectType], ["Rubro", data.industry], ["Objetivo", data.objective]] },
    { title: "Funcionalidades", entries: [["Necesidades", data.features.join(", ") || "Por definir"], ["Otras", data.otherFeatures || "No indicadas"], ...(data.activeUsers.trim() ? [["Usuarios activos en la empresa", data.activeUsers.trim()]] : []), ["Referencias", data.references || "No indicadas"]] },
    { title: "Contacto", entries: [["Nombre", data.name], ["Correo", data.email], ["Empresa", data.company || "No indicada"], ["Teléfono", data.phone || "No indicado"]] },
  ];
  return <div className="requirements-summary">{groups.map((group, index) => <section key={group.title}><div className="summary-heading"><h3><span>0{index + 1}</span>{group.title}</h3><button type="button" onClick={() => onEdit(index)} aria-label={`Editar ${group.title.toLowerCase()}`}><Pencil size={12} aria-hidden="true" />Editar</button></div><dl>{group.entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>)}</div>;
}

export function RequirementsWizard({ sendingEnabled }: { sendingEnabled: boolean }) {
  const [data, setData] = useState<Requirements>(emptyRequirements);
  const [step, setStep] = useState(0);
  const [review, setReview] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        // Preserve incomplete draft strings too; validate business rules on Continue.
        const restored = { ...emptyRequirements };
        for (const key of Object.keys(emptyRequirements) as (keyof Requirements)[]) {
          const value = draft.data?.[key];
          if (key === "features") {
            if (Array.isArray(value)) restored.features = value.filter((item) => featureOptions.includes(item)).slice(0, 8);
          } else if (key === "consent") {
            restored.consent = value === true;
          } else if (typeof value === "string") {
            Object.assign(restored, { [key]: value.slice(0, 2000) });
          }
        }
        setData(restored);
        if (Number.isInteger(draft.step) && draft.step >= 0 && draft.step <= 3) setStep(Math.min(draft.step, stepTitles.length - 1));
      }
    } catch { /* Session storage can be blocked; the form still works in memory. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || sent) return;
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ data, step })); } catch { /* No persistence in private or restricted contexts. */ }
  }, [data, step, loaded, sent]);

  function update<K extends keyof Requirements>(key: K, value: Requirements[K]) {
    setData((previous) => ({ ...previous, [key]: value }));
    setStatus("");
  }

  function fieldProps(key: keyof Requirements, hasHint = false) {
    return { id: key, name: key, "aria-invalid": Boolean(errors[key]), "aria-describedby": [errors[key] ? `${key}-error` : "", hasHint ? `${key}-hint` : ""].filter(Boolean).join(" ") || undefined };
  }

  function changeStep(next: number) {
    setStep(next); setReview(false); setErrors({}); setStatus(""); setConfirmReset(false);
    requestAnimationFrame(() => titleRef.current?.focus());
  }

  function showErrors(nextErrors: Errors) {
    setErrors(nextErrors);
    setStatus("Revisa los campos indicados antes de continuar.");
    requestAnimationFrame(() => {
      const first = Object.keys(nextErrors)[0];
      const field = document.getElementById(first);
      if (field?.tagName === "FIELDSET") field.querySelector<HTMLInputElement>("input")?.focus(); else field?.focus();
    });
  }

  function next(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validateStep(data, step);
    if (Object.keys(nextErrors).length) { showErrors(nextErrors); return; }
    if (step < stepTitles.length - 1) { changeStep(step + 1); return; }
    const result = requirementsSchema.safeParse(data);
    if (!result.success) {
      const key = result.error.issues[0].path[0] as keyof Requirements;
      const invalidStep = stepFields.findIndex((fields) => fields.includes(key));
      setStep(Math.max(0, invalidStep)); showErrors({ [key]: result.error.issues[0].message }); return;
    }
    setErrors({}); setStatus(""); setReview(true);
    requestAnimationFrame(() => titleRef.current?.focus());
  }

  async function copySummary() {
    try { await navigator.clipboard.writeText(formatSummary(data)); setStatus("Resumen copiado. Puedes pegarlo donde lo necesites."); }
    catch { setStatus("El navegador no permite copiar. Usa «Descargar resumen»."); }
  }

  function downloadSummary() {
    const url = URL.createObjectURL(new Blob([formatSummary(data)], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "RiceWare-AI-requisitos.txt"; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setStatus("Resumen descargado. Tus datos no se han enviado.");
  }

  async function send() {
    if (sending) return;
    setSending(true); setStatus("Enviando tu solicitud…");
    try {
      const response = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No pudimos enviar la solicitud. Inténtalo nuevamente.");
      setSent(true); setStatus("Tu solicitud se ha recibido correctamente.");
      try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* No storage. */ }
    } catch (error) { setStatus(error instanceof Error && error.name !== "TimeoutError" ? error.message : "La conexión tardó demasiado. Tus respuestas siguen aquí; puedes volver a intentarlo."); }
    finally { setSending(false); }
  }

  function reset() {
    if (!confirmReset) { setConfirmReset(true); return; }
    setData(emptyRequirements); setStep(0); setReview(false); setErrors({}); setSent(false); setStatus("Borrador eliminado."); setConfirmReset(false);
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* No storage. */ }
    requestAnimationFrame(() => titleRef.current?.focus());
  }

  return <div className="wizard-shell" data-scramble-exclude><StepIndicator current={step} review={review} />
    <form ref={formRef} onSubmit={next} noValidate className="requirements-form">
      <div className="wizard-heading"><h2 ref={titleRef} tabIndex={-1}>{sent ? "Ya tenemos tu idea." : review ? "Tu proyecto, en resumen." : stepTitles[step]}<span className="red-period">{!review && !sent ? "." : ""}</span></h2><p>{sent ? "Conserva una copia del resumen mientras continuamos la conversación." : review ? "Revisa cada detalle. Puedes volver a cualquier paso y editar tus respuestas." : stepDescriptions[step]}</p></div>
      {!review && <div className="wizard-fields" key={step}>
        {step === 0 && <>
          <fieldset id="projectType" className="choice-fieldset" aria-describedby={errors.projectType ? "projectType-error" : undefined}><legend>¿Qué tienes en mente?</legend><div className="project-choices">{projectTypes.map((type) => <label className={`choice-card ${data.projectType === type ? "is-selected" : ""}`} key={type}><input type="radio" name="projectType" value={type} checked={data.projectType === type} onChange={() => update("projectType", type)} aria-invalid={Boolean(errors.projectType)} /><span>{type}</span><span className="choice-indicator">{data.projectType === type ? <Check size={12} aria-hidden="true" /> : <ArrowUpRight size={14} aria-hidden="true" />}</span></label>)}</div>{errors.projectType && <p id="projectType-error" className="field-error">{errors.projectType}</p>}</fieldset>
          <Field name="industry" label="Rubro o actividad" error={errors.industry}><input {...fieldProps("industry")} value={data.industry} maxLength={120} onChange={(e) => update("industry", e.target.value)} placeholder="Por ejemplo, educación o comercio" autoComplete="off" /></Field>
          <Field name="objective" label="¿Qué te gustaría conseguir?" error={errors.objective} hint="Piensa en el problema que quieres resolver o en lo que debería hacer tu sitio."><textarea {...fieldProps("objective", true)} value={data.objective} maxLength={2000} onChange={(e) => update("objective", e.target.value)} placeholder="Cuéntanos tu idea con tus palabras…" rows={3} /></Field>
        </>}
        {step === 1 && <>
          <fieldset className="choice-fieldset"><legend>Funcionalidades que necesitas <span>Puedes elegir varias</span></legend><div className="feature-choices">{featureOptions.map((feature) => <label className={`feature-choice ${data.features.includes(feature) ? "is-selected" : ""}`} key={feature}><input type="checkbox" checked={data.features.includes(feature)} onChange={() => update("features", data.features.includes(feature) ? data.features.filter((item) => item !== feature) : [...data.features, feature])} /><span className="check-box">{data.features.includes(feature) && <Check size={12} aria-hidden="true" />}</span>{feature}</label>)}</div><p className="field-hint">Si aún no lo sabes, puedes continuar sin seleccionar opciones.</p></fieldset>
          {data.features.includes("Otras") && <Field name="otherFeatures" label="Otras funcionalidades" optional error={errors.otherFeatures}><textarea {...fieldProps("otherFeatures")} value={data.otherFeatures} maxLength={1000} onChange={(e) => update("otherFeatures", e.target.value)} rows={2} /></Field>}
          <Field name="activeUsers" label="Si tienes una empresa, ¿cuántos usuarios activos tiene?" optional error={errors.activeUsers}><input {...fieldProps("activeUsers")} inputMode="numeric" value={data.activeUsers} maxLength={12} onChange={(e) => update("activeUsers", e.target.value)} /></Field>
          <Field name="references" label="Sitios que te sirven de referencia" optional error={errors.references} hint="Incluye https:// y separa las direcciones con un salto de línea."><textarea {...fieldProps("references", true)} value={data.references} maxLength={1200} onChange={(e) => update("references", e.target.value)} placeholder="https://ejemplo.com" rows={3} /></Field>
        </>}
        {step === 2 && <>
          <Field name="name" label="Tu nombre" error={errors.name}><input {...fieldProps("name")} value={data.name} maxLength={120} autoComplete="name" onChange={(e) => update("name", e.target.value)} /></Field>
          <Field name="email" label="Correo electrónico" error={errors.email}><input {...fieldProps("email")} type="email" value={data.email} maxLength={254} autoComplete="email" onChange={(e) => update("email", e.target.value)} placeholder="nombre@empresa.com" /></Field>
          <div className="form-row"><Field name="company" label="Empresa" optional error={errors.company}><input {...fieldProps("company")} value={data.company} maxLength={160} autoComplete="organization" onChange={(e) => update("company", e.target.value)} /></Field><Field name="phone" label="Teléfono" optional error={errors.phone}><input {...fieldProps("phone")} type="tel" value={data.phone} maxLength={60} autoComplete="tel" onChange={(e) => update("phone", e.target.value)} /></Field></div>
          <div className="honeypot" aria-hidden="true"><label htmlFor="website">Deja este campo vacío</label><input id="website" name="website" tabIndex={-1} autoComplete="off" value={data.website} onChange={(e) => update("website", e.target.value)} /></div>
          <div className="consent-field"><label><input {...fieldProps("consent")} type="checkbox" checked={data.consent} onChange={(e) => update("consent", e.target.checked)} /><span>Acepto el tratamiento de mis datos para preparar y atender esta solicitud.</span></label><details><summary>¿Cómo se utilizan mis datos?</summary><p>El borrador se guarda en esta pestaña hasta cerrar la sesión o eliminarlo. Copiar y descargar no envían datos. {sendingEnabled ? "Al enviar, los datos se guardan en Supabase y se envía un aviso al equipo desde la cuenta de Gmail configurada por RiceWare.AI." : "La integración de envío está pendiente; por ahora tus respuestas permanecen en tu navegador."}</p></details>{errors.consent && <p className="field-error" id="consent-error">{errors.consent}</p>}</div>
        </>}
      </div>}
      {review && <><RequirementSummary data={data} onEdit={changeStep} />{!sendingEnabled && <div className="integration-notice"><FileText size={17} aria-hidden="true" /><div><strong>Integración de envío pendiente</strong><p>Tu resumen está listo. Puedes copiarlo o descargarlo; todavía no se ha enviado a RiceWare.AI.</p></div></div>}<div className="summary-actions"><button type="button" className="button button-secondary" onClick={copySummary}><Copy size={15} aria-hidden="true" />Copiar resumen</button><button type="button" className="button button-secondary" onClick={downloadSummary}><Download size={15} aria-hidden="true" />Descargar resumen</button></div>{sendingEnabled && !sent && <button className="button button-primary send-button" type="button" disabled={sending} onClick={send}>{sending ? <Loader2 size={16} className="spinner" aria-hidden="true" /> : <ArrowUpRight size={16} aria-hidden="true" />}{sending ? "Enviando solicitud…" : "Enviar solicitud"}</button>}{sent && <div className="sent-notice"><CheckCheck size={22} aria-hidden="true" />Solicitud recibida</div>}</>}
      {!review && <div className="wizard-navigation">{step > 0 ? <button type="button" className="back-button" onClick={() => changeStep(step - 1)}><ArrowLeft size={16} aria-hidden="true" />Atrás</button> : <span className="step-note">A tu ritmo, sin compromiso.</span>}<button type="submit" className="button button-primary">{step === stepTitles.length - 1 ? "Revisar resumen" : "Continuar"}<ArrowRight size={16} aria-hidden="true" /></button></div>}
      <p className="form-status" role="status" aria-live="polite">{status}</p>
    </form>
    <div className="wizard-footnote"><span><span className="status-dot" />{loaded ? "Borrador de esta sesión" : "Preparando asistente"}</span><button type="button" onClick={reset}><RotateCcw size={12} aria-hidden="true" />{confirmReset ? "Confirmar eliminación" : "Borrar borrador"}</button>{confirmReset && <button type="button" onClick={() => setConfirmReset(false)}>Cancelar</button>}</div>
  </div>;
}
