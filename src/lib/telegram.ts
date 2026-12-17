import "server-only";
import { ProxyAgent, fetch as undiciFetch } from "undici";

const ATTEMPT_TIMEOUT_MS = 7000;

/**
 * POSTs JSON to the Telegram Bot API. When TELEGRAM_PROXY is set (optional,
 * local development behind a VPN) the request goes through that HTTP proxy,
 * since Node's fetch ignores the Windows/VPN system proxy.
 * On Vercel TELEGRAM_PROXY is unset and the request goes out directly.
 *
 * Each proxied request opens a fresh tunnel: VPN proxies silently drop idle
 * connections, and a reused dead connection hangs until the timeout.
 */
async function postOnce(url: string, body: string): Promise<{ ok: boolean; status: number; text: string }> {
  const init = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
  };
  const proxy = process.env.TELEGRAM_PROXY;
  if (!proxy) {
    const res = await fetch(url, init);
    return { ok: res.ok, status: res.status, text: await res.text() };
  }
  const dispatcher = new ProxyAgent(proxy);
  try {
    // read the whole response before closing the tunnel
    const res = await undiciFetch(url, { ...init, dispatcher });
    return { ok: res.ok, status: res.status, text: await res.text() };
  } finally {
    dispatcher.close().catch(() => {});
  }
}

/** Tries twice on network errors/timeouts. HTTP error responses are returned, not retried. */
async function postToTelegram(url: string, payload: unknown) {
  const body = JSON.stringify(payload);
  try {
    return await postOnce(url, body);
  } catch (err) {
    console.warn("[order] Telegram request failed, retrying once:", (err as Error).name);
    return postOnce(url, body);
  }
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Calls a Bot API method (sendMessage, copyMessage, ...) and returns its `result`, or null on any failure.
 * Used by mini, the customer assistant, which can have its own bot token (MINI_TELEGRAM_BOT_TOKEN) or share
 * TELEGRAM_BOT_TOKEN with the order form below.
 */
export async function callTelegram<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T | null> {
  const token = process.env.MINI_TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error(`[telegram] MINI_TELEGRAM_BOT_TOKEN/TELEGRAM_BOT_TOKEN is missing (${method})`);
    return null;
  }
  try {
    const res = await postToTelegram(`https://api.telegram.org/bot${token}/${method}`, payload);
    if (!res.ok) {
      console.error(`[telegram] ${method} failed`, res.status, res.text);
      return null;
    }
    return (JSON.parse(res.text) as { result: T }).result;
  } catch (err) {
    console.error(`[telegram] ${method} request failed`, err);
    return null;
  }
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
    const res = await postToTelegram(`https://api.telegram.org/bot${token}/sendMessage`, {
      chat_id: chatId,
      text: html,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    });
    if (!res.ok) console.error("[order] Telegram API error", res.status, res.text);
    return res.ok;
  } catch (err) {
    console.error("[order] Telegram request failed", err);
    return false;
  }
}
