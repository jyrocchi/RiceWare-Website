export type ShowcaseProject = {
  id: string;
  name: string;
  subtitle: string;
  title: readonly string[];
  description: string;
  focus: string;
  services: string;
  tone: "green" | "sky" | "scarlet";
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
    image: { src: "/assets/projects/agrocamp.webp", alt: "Panel de AgroCamp con el estado de los campos, etapas de cultivo y últimos registros de labores", width: 1600, height: 900 },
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
    image: { src: "/assets/projects/jyrocam.webp", alt: "Aplicación de escritorio JyroCam mostrando video recibido desde Android y sus controles de grabación y cámara virtual", width: 1444, height: 1089 },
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
];
