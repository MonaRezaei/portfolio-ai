import "server-only";

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Sends an HTML-formatted message to the site owner's Telegram chat. Returns true on success. */
export async function sendTelegramMessage(html: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    if (process.env.NODE_ENV !== "production") {
      // Local development without a bot: log the order instead of failing.
      console.info("[order] TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID not set. Message:\n" + html);
      return true;
    }
    console.error("[order] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is missing");
    return false;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: html,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[order] Telegram API error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("[order] Telegram request failed", err);
    return false;
  }
}
