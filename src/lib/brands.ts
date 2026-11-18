import catalog from "../../public/brands/catalog.json";

export type BrandLogo = {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  wordmark?: boolean;
};

export const brandMarquee = {
  title: "El stack detrás de nuestros proyectos",
  description: "Tecnologías para la web, aplicaciones nativas y herramientas de desarrollo.",
  rows: [catalog.web, catalog.native] as const,
};
