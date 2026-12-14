export type ShowcaseProject = {
  id: string;
  name: string;
  subtitle: string;
  title: readonly string[];
  description: string;
  focus: string;
  services: string;
  tone: "green" | "sky" | "scarlet" | "orange";
  kind: "Proyecto realizado" | "Concepto de interfaz";
  image?: { src: string; alt: string; width: number; height: number };
};

export const showcaseProjects: readonly ShowcaseProject[] = [
  {
    id: "agrocamp",
    name: "AgroCamp",
    subtitle: "Gestión agrícola en terreno",
    title: ["Tu campo,", "en una sola vista."],
    description: "Una aplicación para administrar campos, coordinar equipos y registrar labores, con seguimiento de etapas y reportes desde el panel de gestión.",
    focus: "Gestión agrícola y seguimiento\nde labores en terreno",
    services: "Diseño UI/UX · Aplicación web PWA\nSupabase · Roles y reportes",
    tone: "green",
    kind: "Proyecto realizado",
    image: { src: "/assets/projects/agrocamp.webp", alt: "Panel de AgroCamp con el estado de los campos, etapas de cultivo y últimos registros de labores", width: 1600, height: 1231 },
  },
  {
    id: "jyrocam",
    name: "JyroCam",
    subtitle: "De tu Android a tu PC",
    title: ["Tu cámara Android,", "en tu escritorio."],
    description: "Video del teléfono al PC con grabación, ajustes de imagen y cámara virtual. Una app nativa Android conectada a su aplicación de escritorio para Windows.",
    focus: "Captura y transmisión de video\nentre Android y Windows",
    services: "App Android · App de escritorio\nStreaming · Cámara virtual · NDI opcional",
    tone: "sky",
    kind: "Proyecto realizado",
    image: { src: "/assets/projects/jyrocam.webp", alt: "Aplicación de escritorio JyroCam mostrando video recibido desde Android y sus controles de grabación y cámara virtual", width: 1252, height: 944 },
  },
  {
    id: "ricespace",
    name: "RiceSpace",
    subtitle: "Copiloto de requisitos",
    title: ["Una base común", "para cada requisito."],
    description: "Una plataforma para organizar ideas, conectar decisiones y dar seguimiento al alcance del proyecto.",
    focus: "Organización de requisitos\ny definición de alcance",
    services: "Diseño UI/UX · Web app\nIntegraciones e IA",
    tone: "scarlet",
    kind: "Concepto de interfaz",
  },
  {
    id: "lapica",
    name: "LaPicá",
    subtitle: "El hambre tiene mapa",
    title: ["Tu barrio,", "en el mapa."],
    description: "PWA gastronómica para explorar locales, guardar favoritos y aportar datos del barrio. Mapa interactivo con MapLibre, 60 locales piloto en el Maule, catálogo de 346 comunas.",
    focus: "Descubrimiento gastronómico\ny aportes colaborativos",
    services: "PWA · MapLibre GL · Supabase\nCloudflare Workers · PostGIS",
    tone: "orange",
    kind: "Proyecto realizado",
    image: { src: "/assets/projects/lapica.webp", alt: "Mapa interactivo de LaPicá mostrando locales gastronómicos en Molina, Curicó y Talca con filtros y geolocalización", width: 1359, height: 937 },
  },
];
