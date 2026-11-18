export function getLeadDeliveryConfig() {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const resendFromEmail = process.env.RESEND_FROM_EMAIL?.trim();
  const leadsNotificationEmail = process.env.LEADS_NOTIFICATION_EMAIL?.trim();

  if (!supabaseUrl || !supabaseSecretKey || !resendApiKey || !resendFromEmail || !leadsNotificationEmail) return null;
  try {
    if (new URL(supabaseUrl).protocol !== "https:") return null;
  } catch {
    return null;
  }

  return { supabaseUrl, supabaseSecretKey, resendApiKey, resendFromEmail, leadsNotificationEmail };
}

export function isLeadDeliveryConfigured() {
  return getLeadDeliveryConfig() !== null;
}
