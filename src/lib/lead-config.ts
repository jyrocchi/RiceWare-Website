export function getLeadDeliveryConfig() {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  const notificationWebhookUrl = process.env.LEADS_NOTIFICATION_WEBHOOK_URL?.trim();
  const notificationToken = process.env.LEADS_NOTIFICATION_TOKEN?.trim();

  if (!supabaseUrl || !supabaseSecretKey || !notificationWebhookUrl || !notificationToken) return null;
  try {
    if (new URL(supabaseUrl).protocol !== "https:") return null;
    const notificationUrl = new URL(notificationWebhookUrl);
    if (notificationUrl.protocol !== "https:" || notificationUrl.hostname !== "script.google.com" || !notificationUrl.pathname.endsWith("/exec")) return null;
  } catch {
    return null;
  }

  return { supabaseUrl, supabaseSecretKey, notificationWebhookUrl, notificationToken };
}

export function isLeadDeliveryConfigured() {
  return getLeadDeliveryConfig() !== null;
}
