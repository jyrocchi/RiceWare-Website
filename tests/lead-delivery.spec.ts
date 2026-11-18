import { expect, test } from "@playwright/test";
import { NextRequest } from "next/server";
import { POST } from "../src/app/api/leads/route";

const requirements = {
  projectType: "Aplicación web",
  industry: "Educación",
  objective: "Organizar las reservas de las clases.",
  features: ["Reservas", "Otras"],
  otherFeatures: "Avisos por correo",
  activeUsers: "25",
  name: "Persona de prueba",
  email: "cliente@example.com",
  company: "Empresa de prueba",
  phone: "123456789",
  consent: true,
};

const env = {
  SUPABASE_URL: "https://store.example.com",
  SUPABASE_SECRET_KEY: "supabase-test",
  RESEND_API_KEY: "resend-test",
  RESEND_FROM_EMAIL: "RiceWare.AI <contacto@example.com>",
  LEADS_NOTIFICATION_EMAIL: "equipo@example.com",
};

for (const scenario of ["mail accepted", "mail rejected", "database rejected"] as const) {
  test(`Contacto guarda antes de notificar: ${scenario}`, async () => {
    const originalEnv = { ...process.env };
    const originalFetch = globalThis.fetch;
    const calls: { url: string; method: string; body: unknown; authorization: string | null }[] = [];
    Object.assign(process.env, env);
    globalThis.fetch = async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      calls.push({ url: url.toString(), method: request.method, body: await request.json(), authorization: request.headers.get("Authorization") });

      if (url.origin === env.SUPABASE_URL && url.pathname === "/rest/v1/leads") {
        if (request.method === "POST") return scenario === "database rejected"
          ? Response.json({ message: "Database unavailable" }, { status: 503 })
          : Response.json({ id: "lead-test" }, { status: 201 });
        if (request.method === "PATCH") return new Response(null, { status: 204 });
      }
      if (url.href === "https://api.resend.com/emails") return scenario === "mail rejected"
        ? Response.json({ message: "Sender domain not verified" }, { status: 403 })
        : Response.json({ id: "email-test" });
      throw new Error(`Unexpected fetch: ${url}`);
    };

    try {
      const response = await POST(new NextRequest("http://localhost/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requirements, website: "" }),
      }));

      expect(calls[0]).toMatchObject({
        url: expect.stringContaining(`${env.SUPABASE_URL}/rest/v1/leads`), method: "POST",
        body: { source: "RiceWare.AI", requirements },
      });
      expect(calls[0].body).toEqual({ source: "RiceWare.AI", requirements });
      if (scenario === "database rejected") {
        expect(response.status).toBe(502);
        expect(calls).toHaveLength(1);
        return;
      }

      const accepted = scenario === "mail accepted";
      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ received: true, notificationSent: accepted });
      expect(calls[1]).toMatchObject({
        url: "https://api.resend.com/emails", method: "POST", authorization: `Bearer ${env.RESEND_API_KEY}`,
        body: { from: env.RESEND_FROM_EMAIL, to: [env.LEADS_NOTIFICATION_EMAIL], reply_to: [requirements.email], text: expect.stringContaining(requirements.objective) },
      });
      expect(calls).toHaveLength(accepted ? 3 : 2);
      if (accepted) expect(calls[2]).toMatchObject({
        url: `${env.SUPABASE_URL}/rest/v1/leads?id=eq.lead-test`, method: "PATCH", body: { notification_sent: true },
      });
    } finally {
      globalThis.fetch = originalFetch;
      for (const key of Object.keys(env)) {
        if (originalEnv[key] === undefined) delete process.env[key];
        else process.env[key] = originalEnv[key];
      }
    }
  });
}
