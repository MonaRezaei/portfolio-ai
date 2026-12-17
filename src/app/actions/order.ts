"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { services } from "@/lib/site";
import { getStore } from "@/lib/mini/store";
import { escapeHtml, sendTelegramMessage } from "@/lib/telegram";

export type OrderField = "name" | "contact" | "message";

export type OrderState = {
  status: "idle" | "success" | "error";
  id?: number;
  /** Code for the "continue with mini in Telegram" link: /start o<startId> picks up this order. */
  startId?: string;
  fieldErrors?: OrderField[];
  error?: "rate" | "server";
};

const budgets = ["unsure", "low", "mid", "high"] as const;

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  contact: z.string().trim().min(4).max(120),
  service: z.enum(services).catch("other"),
  budget: z.enum(budgets).catch("unsure"),
  message: z.string().trim().min(10).max(3000),
  locale: z.enum(["fa", "en"]).catch("fa"),
});

// Labels for the Telegram message, which Mona always reads in Persian.
const serviceLabel = { website: "سایت", bot: "ربات", app: "اپلیکیشن", other: "مطمئن نیست" };
const budgetLabel = {
  unsure: "نمی‌دونه",
  low: "کم (زیر ۱۰ میلیون / ۳۰۰ دلار)",
  mid: "متوسط (۱۰ تا ۳۰ میلیون / ۳۰۰ تا ۱۰۰۰ دلار)",
  high: "زیاد (بالای ۳۰ میلیون / ۱۰۰۰ دلار)",
};

// Best-effort limit of 5 requests per 10 minutes per IP. It lives in memory,
// so on serverless hosting each instance keeps its own count.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_REQUESTS;
}

export async function submitOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  // Honeypot: real people never see or fill this field.
  if (formData.get("company")) return { status: "success", id: Date.now() };

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fields = new Set(parsed.error.issues.map((i) => i.path[0]));
    const fieldErrors = (["name", "contact", "message"] as const).filter((f) => fields.has(f));
    return { status: "error", fieldErrors };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) return { status: "error", error: "rate" };

  const d = parsed.data;
  const text = [
    "<b>سفارش جدید از سایت</b>",
    "",
    `<b>اسم:</b> ${escapeHtml(d.name)}`,
    `<b>راه ارتباطی:</b> ${escapeHtml(d.contact)}`,
    `<b>خدمت:</b> ${serviceLabel[d.service]}`,
    `<b>بودجه:</b> ${budgetLabel[d.budget]}`,
    `<b>زبان سایت:</b> ${d.locale === "fa" ? "فارسی" : "انگلیسی"}`,
    "",
    escapeHtml(d.message),
  ].join("\n");

  const ok = await sendTelegramMessage(text);
  if (!ok) return { status: "error", error: "server" };

  // Keep the order for mini, so the customer can continue in Telegram where mini already knows it.
  // The code is unguessable, since the link is the only key to it. A storage failure doesn't fail the order.
  const startId = randomBytes(9).toString("base64url");
  try {
    await getStore().saveOrder(startId, {
      name: d.name,
      contact: d.contact,
      service: serviceLabel[d.service],
      budget: budgetLabel[d.budget],
      message: d.message,
    });
  } catch (err) {
    console.error("[order] could not save the order for mini", err);
    return { status: "success", id: Date.now() };
  }
  return { status: "success", id: Date.now(), startId };
}
