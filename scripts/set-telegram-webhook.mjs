// Connects the Telegram bot to mini on the live site, or shows how it's connected.
//
//   node scripts/set-telegram-webhook.mjs info   read-only: the bot's username and current webhook
//   node scripts/set-telegram-webhook.mjs set    send every message the bot receives to the site's /api/telegram
//   node scripts/set-telegram-webhook.mjs off    disconnect mini (the order form keeps working)
//
// Reads MINI_TELEGRAM_BOT_TOKEN (or TELEGRAM_BOT_TOKEN), TELEGRAM_WEBHOOK_SECRET, TELEGRAM_PROXY and NEXT_PUBLIC_SITE_URL from .env.local.
import { readFileSync } from "node:fs";
import { ProxyAgent, fetch } from "undici";

const env = { ...process.env };
try {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const token = env.MINI_TELEGRAM_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN;
if (!token) throw new Error("MINI_TELEGRAM_BOT_TOKEN or TELEGRAM_BOT_TOKEN is missing");
const site = (env.NEXT_PUBLIC_SITE_URL || "https://mona-rezaei.vercel.app").replace(/\/$/, "");
const dispatcher = env.TELEGRAM_PROXY ? new ProxyAgent(env.TELEGRAM_PROXY) : undefined;

async function call(method, payload = {}) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    dispatcher,
  });
  const body = await res.json();
  if (!body.ok) throw new Error(`${method}: ${body.description}`);
  return body.result;
}

const mode = process.argv[2] ?? "info";
const me = await call("getMe");
console.log(`bot: @${me.username}`);

if (mode === "set") {
  if (!env.TELEGRAM_WEBHOOK_SECRET) throw new Error("TELEGRAM_WEBHOOK_SECRET is missing");
  await call("setWebhook", {
    url: `${site}/api/telegram`,
    secret_token: env.TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ["message"],
    drop_pending_updates: true,
  });
  console.log(`connected: ${site}/api/telegram`);
} else if (mode === "off") {
  await call("deleteWebhook");
  console.log("disconnected");
}

const info = await call("getWebhookInfo");
console.log(`webhook: ${info.url || "(none)"}`);
if (info.last_error_message) console.log(`last error: ${info.last_error_message}`);
console.log(`pending updates: ${info.pending_update_count}`);
