function doGet() {
  return jsonResponse_({ ok: true, service: "RiceWare.AI notifications" });
}

function doPost(event) {
  try {
    const contents = event && event.postData && event.postData.contents;
    if (!contents || contents.length > 20000) return jsonResponse_({ sent: false });

    const payload = JSON.parse(contents);
    const properties = PropertiesService.getScriptProperties();
    const expectedToken = properties.getProperty("LEADS_NOTIFICATION_TOKEN");
    const recipient = properties.getProperty("LEADS_NOTIFICATION_EMAIL");

    if (!expectedToken || payload.token !== expectedToken || !recipient) return jsonResponse_({ sent: false });

    const subject = safeHeader_(payload.subject, 250);
    const text = typeof payload.text === "string" ? payload.text.slice(0, 18000) : "";
    const replyTo = isEmail_(payload.replyTo) ? payload.replyTo : undefined;
    if (!subject || !text) return jsonResponse_({ sent: false });

    GmailApp.sendEmail(recipient, subject, text, {
      name: "RiceWare.AI",
      ...(replyTo ? { replyTo } : {}),
    });

    return jsonResponse_({ sent: true });
  } catch {
    console.error("Lead notification could not be sent.");
    return jsonResponse_({ sent: false });
  }
}

function safeHeader_(value, maxLength) {
  return typeof value === "string" ? value.replace(/[\r\n]+/g, " ").trim().slice(0, maxLength) : "";
}

function isEmail_(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function jsonResponse_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
