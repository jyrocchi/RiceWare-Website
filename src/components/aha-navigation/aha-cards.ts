export const ahaTransitionAssets = {
  inicio: "/assets/aha-cards/aha-transition-A-hd.webp",
  nosotros: "/assets/aha-cards/aha-transition-10-hd.webp",
  servicios: "/assets/aha-cards/aha-transition-J-hd.webp",
  proyectos: "/assets/aha-cards/aha-transition-K-hd.webp",
  contacto: "/assets/aha-cards/aha-back.png",
} as const;

export const ahaCards = [
  { href: "/", sectionId: "inicio", image: ahaTransitionAssets.inicio, fallback: "/assets/aha-cards/aha-A.webp", label: "Inicio", rank: "A" },
  { href: "/#nosotros", sectionId: "nosotros", image: ahaTransitionAssets.nosotros, fallback: "/assets/aha-cards/aha-10.webp", label: "Nosotros", rank: "10" },
  { href: "/#servicios", sectionId: "servicios", image: ahaTransitionAssets.servicios, fallback: "/assets/aha-cards/aha-J.webp", label: "Servicios", rank: "J" },
  { href: "/#proyectos", sectionId: "proyectos", image: ahaTransitionAssets.proyectos, fallback: "/assets/aha-cards/aha-K.webp", label: "Proyectos", rank: "K" },
  { href: "/contacto", sectionId: null, image: ahaTransitionAssets.contacto, fallback: ahaTransitionAssets.contacto, label: "Contacto", rank: "BACK" },
] as const;

// Proceso is part of the services flow, so it shares the J without adding a navbar item.
const processDestination = { ...ahaCards[2], href: "/#proceso", sectionId: "proceso", label: "Proceso" } as const;
export const ahaDestinations = [ahaCards[0], ahaCards[1], ahaCards[2], processDestination, ahaCards[3], ahaCards[4]] as const;

export type AhaDestination = (typeof ahaDestinations)[number];
