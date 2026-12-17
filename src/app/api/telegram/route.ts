import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { claudeBrain } from "@/lib/mini/brain";
import { telegramBot } from "@/lib/mini/bot";
import { handleUpdate, type TgUpdate } from "@/lib/mini/handle-update";
import { getStore } from "@/lib/mini/store";

// Room for one Claude reply plus a hand-off summary.
export const maxDuration = 60;

function sameSecret(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Telegram's webhook for mini. Telegram sends every message the bot receives here, with the secret set by
 * scripts/set-telegram-webhook.mjs in a header. The update is handled after the response, so Telegram gets
 * its 200 right away and doesn't retry while Claude is thinking.
 */
export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!secret || !sameSecret(given, secret)) return new Response("forbidden", { status: 403 });

  const ownerChatId = Number(process.env.TELEGRAM_CHAT_ID);
  if (!ownerChatId) {
    console.error("[mini] TELEGRAM_CHAT_ID is missing");
    return new Response("ok");
  }

  let update: TgUpdate;
  try {
    update = await request.json();
  } catch {
    return new Response("bad request", { status: 400 });
  }

  after(async () => {
    try {
      await handleUpdate(update, { store: getStore(), brain: claudeBrain, bot: telegramBot, ownerChatId });
    } catch (err) {
      console.error("[mini] update failed", err);
    }
  });
  return new Response("ok");
}
