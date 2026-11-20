import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { formatSummary, requirementsSchema } from "@/lib/requirements";
import { getLeadDeliveryConfig } from "@/lib/lead-config";
import { site } from "@/lib/site";

export const runtime = "nodejs";
const attempts = new Map<string, { count: number; expires: number }>();
const WINDOW = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowedOrigin = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : request.nextUrl.origin;
  if (origin && origin !== allowedOrigin) return NextResponse.json({ error: "El origen de la solicitud no es válido." }, { status: 403 });
  if (!request.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "El formato de la solicitud no es válido." }, { status: 415 });
  if (Number(request.headers.get("content-length")) > 20000) return NextResponse.json({ error: "La solicitud es demasiado extensa." }, { status: 413 });

  // Best-effort per-instance throttling. Use a shared gateway/Redis limiter for multiple replicas.
  const now = Date.now();
  for (const [key, record] of attempts) if (record.expires < now) attempts.delete(key);
  const key = createHash("sha256").update(request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local").digest("hex");
  const record = attempts.get(key) || { count: 0, expires: now + WINDOW };
  if (record.count >= 5) return NextResponse.json({ error: "Has realizado varias solicitudes. Espera unos minutos e inténtalo de nuevo." }, { status: 429, headers: { "Retry-After": "600" } });
  record.count += 1;
  if (attempts.size < 10000 || attempts.has(key)) attempts.set(key, record);

  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 20000) return NextResponse.json({ error: "La solicitud es demasiado extensa." }, { status: 413 });
    body = JSON.parse(raw);
  } catch { return NextResponse.json({ error: "No pudimos leer la solicitud. Revisa los datos e inténtalo nuevamente." }, { status: 400 }); }
  const parsed = requirementsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Revisa los campos del formulario.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  const config = getLeadDeliveryConfig();
  if (!config) return NextResponse.json({ error: "Integración de envío pendiente. Puedes copiar o descargar tu resumen." }, { status: 503 });
  try {
    const supabase = createClient(config.supabaseUrl, config.supabaseSecretKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { website: _honeypot, ...requirements } = parsed.data;
    const { data: lead, error: insertError } = await supabase.from("leads").insert({ source: "RiceWare.AI", requirements }).select("id").single();
    if (insertError || !lead) throw insertError || new Error("Lead insert failed");

    let notificationSent = false;
    let resendStatus: number | undefined;
    try {
      const notificationResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          "Content-Type": "application/json",
          "User-Agent": "RiceWare.AI/1.0",
        },
        body: JSON.stringify({
          from: config.resendFromEmail,
          to: [config.leadsNotificationEmail],
          subject: `Nueva solicitud de ${requirements.name.replace(/[\r\n]+/g, " ").slice(0, 100)} — ${site.name}`,
          reply_to: [requirements.email],
          text: formatSummary(requirements),
        }),
        signal: AbortSignal.timeout(10000),
        // Workers only supports follow/manual. The status check rejects any 3xx.
        redirect: "manual",
      });
      resendStatus = notificationResponse.status;
      if (!notificationResponse.ok) throw new Error("Resend refused the notification");
      const notificationResult = await notificationResponse.json().catch(() => null) as { id?: string } | null;
      if (typeof notificationResult?.id !== "string" || !notificationResult.id) throw new Error("Resend did not return an email ID");
      notificationSent = true;
      const { error: statusError } = await supabase.from("leads").update({ notification_sent: true }).eq("id", lead.id);
      if (statusError) console.error("Lead notification status could not be updated.");
    } catch (error) {
      if (notificationSent) console.error("Lead notification status could not be updated.");
      else console.error({
        message: "Lead was stored, but Resend did not confirm the notification.",
        resendStatus: resendStatus ?? null,
        reason: resendStatus !== undefined
          ? (resendStatus >= 200 && resendStatus < 300 ? "missing_email_id" : "http_error")
          : (error instanceof Error && error.name === "TimeoutError" ? "timeout" : "request_failed"),
      });
    }

    return NextResponse.json({ received: true, notificationSent }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No pudimos registrar la solicitud en este momento. Tus respuestas siguen guardadas en esta sesión; vuelve a intentarlo o descarga el resumen." }, { status: 502 });
  }
}
