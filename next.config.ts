import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ] }, {
      source: "/assets/aha-cards/:file(aha-transition-.*-hd\\.webp|aha-back\\.png)",
      // These names are stable, not content-hashed. Allow reuse, then revalidate.
      headers: [{ key: "Cache-Control", value: "public, max-age=3600" }],
    }];
  },
};

export default nextConfig;
