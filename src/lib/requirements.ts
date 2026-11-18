import { z } from "zod";

export const projectTypes = ["Sitio corporativo", "E-commerce", "Landing page", "Aplicación web", "Aún no lo sé"] as const;
export const featureOptions = ["Catálogo", "Reservas", "Cuentas de usuario", "Panel de administración", "Integraciones e IA", "Formularios", "Otras"] as const;
const text = (max = 2000) => z.string().trim().max(max, `Usa un máximo de ${max} caracteres.`);
export const requirementsSchema = z.object({
  projectType: z.enum(projectTypes, { error: "Selecciona un tipo de proyecto." }),
  industry: text(120).min(2, "Indica el rubro de tu proyecto."),
  objective: text().min(15, "Describe tu objetivo con al menos 15 caracteres."),
  features: z.array(z.enum(featureOptions)).max(8),
  otherFeatures: text(1000),
  activeUsers: z.string().trim().regex(/^\d{0,12}$/, "Ingresa un número entero no negativo de hasta 12 dígitos.").default(""),
  references: text(1200).refine((value) => !value || value.split(/\s+/).every((item) => {
    try { return ["https:", "http:"].includes(new URL(item).protocol); } catch { return false; }
  }), "Usa direcciones completas con https://, una por línea."),
  name: text(120).min(2, "Escribe tu nombre."),
  email: text(254).email("Escribe un correo válido, por ejemplo nombre@empresa.com."),
  company: text(160),
  phone: text(60),
  consent: z.boolean().refine(Boolean, "Necesitamos tu consentimiento para tratar estos datos."),
  website: z.string().max(0, "No se pudo validar la solicitud."),
});

export type Requirements = z.infer<typeof requirementsSchema>;
export const emptyRequirements: Requirements = {
  projectType: "" as Requirements["projectType"], industry: "", objective: "", features: [], otherFeatures: "", activeUsers: "", references: "",
  name: "", email: "", company: "", phone: "", consent: false, website: "",
};
export const stepFields: (keyof Requirements)[][] = [
  ["projectType", "industry", "objective"],
  ["features", "otherFeatures", "activeUsers", "references"],
  ["name", "email", "company", "phone", "consent", "website"],
];

export function validateStep(data: Requirements, step: number) {
  const result = requirementsSchema.safeParse(data);
  const errors: Partial<Record<keyof Requirements, string>> = {};
  if (!result.success) for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof Requirements;
    if (stepFields[step].includes(key) && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function formatSummary(data: Omit<Requirements, "website">) {
  return ["RiceWare.AI — Resumen de requisitos", "", "01 / Proyecto", `Tipo: ${data.projectType}`, `Rubro: ${data.industry}`, `Objetivo: ${data.objective}`,
    "", "02 / Funcionalidades", `Necesidades: ${data.features.join(", ") || "Por definir"}`, `Otras: ${data.otherFeatures || "No indicadas"}`,
    ...(data.activeUsers.trim() ? [`Usuarios activos en la empresa: ${data.activeUsers.trim()}`] : []), `Referencias: ${data.references || "No indicadas"}`,
    "", "03 / Contacto", `Nombre: ${data.name}`, `Correo: ${data.email}`, `Empresa: ${data.company || "No indicada"}`, `Teléfono: ${data.phone || "No indicado"}`,
    "", "Este documento reúne tus respuestas; no constituye una cotización.",
  ].join("\n");
}
