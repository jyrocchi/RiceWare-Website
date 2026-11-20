import { site } from "./site";

export const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://riceware.site").origin;

export const openGraphDefaults = {
  type: "website",
  locale: "es_CL",
  siteName: site.name,
} as const;
