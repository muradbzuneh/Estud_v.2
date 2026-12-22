/**
 * Sends a Telegram notification to the Bekise admin/founder chat when a new user
 * signs up or joins the WaitKit waitlist.
 * Requires `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in environment variables.
 */
export async function sendTelegramNewUserAlert(params: {
  name?: string | null;
  email: string;
  phone?: string | null;
  source?: string;
}): Promise<boolean> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!botToken || !chatId) {
    return false;
  }

  const lines = [
    "🎉 New Bekise User Signed Up!",
    params.name ? `👤 Name: ${params.name}` : null,
    `📧 Email: ${params.email}`,
    params.phone ? `📱 Phone: ${params.phone}` : null,
    `🔗 Source: ${params.source || "bekise-web"}`,
    `🕒 Time: ${new Date().toISOString()}`,
  ].filter(Boolean);

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn("[Telegram] Failed to send notification:", res.status, errText);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[Telegram] Notification request failed:", err);
    return false;
  }
}
