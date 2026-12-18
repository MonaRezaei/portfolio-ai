import { GoogleGenAI, ThinkingLevel, Type, type Content, type GenerateContentConfig, type Schema } from "@google/genai";
import { ProxyAgent, fetch as undiciFetch } from "undici";
import { z } from "zod";
import { MINI_SYSTEM } from "./prompt";
import type { Conversation, Handoff, MiniTurn } from "./types";

// Fast free-tier Gemini model by default; override with GEMINI_MODEL / GEMINI_SUMMARY_MODEL if needed.
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_MODEL = "gemini-4-hydrogen";
export const REQUEST_TIMEOUT_MS = 20_000;

export function modelCandidates(preferredEnv?: "GEMINI_SUMMARY_MODEL"): string[] {
  const primary =
    (preferredEnv ? process.env[preferredEnv] : undefined) || process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const fallback =
    process.env.GEMINI_FALLBACK_MODEL || (primary === FALLBACK_MODEL ? DEFAULT_MODEL : FALLBACK_MODEL);
  return [...new Set([primary, fallback].filter(Boolean))];
}

/** Whether an API failure is transient/capacity-related and worth trying the fallback model for. */
export function isTransientModelError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /429|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|TimeoutError|AbortError|timed out|high demand/i.test(msg);
}

const TurnSchema = z.object({
  reply: z.string(),
  handoff: z.enum(["none", "price", "expert", "human", "unsure"]),
  customer_name: z.string().nullable(),
  need: z.string().nullable(),
});

const TURN_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    handoff: { type: Type.STRING, enum: ["none", "price", "expert", "human", "unsure"] },
    customer_name: { type: Type.STRING, nullable: true },
    need: { type: Type.STRING, nullable: true },
  },
  required: ["reply", "handoff", "customer_name", "need"],
};

/**
 * The Gemini client (reads GEMINI_API_KEY). If a local HTTP proxy is set (GEMINI_PROXY, or the
 * TELEGRAM_PROXY used for the bot), requests go through it; otherwise, as on Vercel, they go out directly.
 */
function makeClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");
  const proxy = process.env.GEMINI_PROXY || process.env.TELEGRAM_PROXY;
  if (!proxy) return new GoogleGenAI({ apiKey });

  const viaProxy = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const dispatcher = new ProxyAgent(proxy);
    try {
      const res = await undiciFetch(input as string, { ...(init as object), dispatcher });
      const buf = await res.arrayBuffer();
      return new Response(buf, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers as unknown as HeadersInit,
      });
    } finally {
      dispatcher.close().catch(() => {});
    }
  };
  return new GoogleGenAI({ apiKey, httpOptions: { fetch: viaProxy } });
}

let client: GoogleGenAI | null = null;
export const genai = () => (client ??= makeClient());

export interface Brain {
  reply(conv: Conversation, message: string): Promise<MiniTurn>;
  summarize(conv: Conversation, reason: Handoff): Promise<string>;
}

/** The conversation so far plus the new message, as Gemini API contents. */
function toContents(conv: Conversation, message: string): Content[] {
  const raw: { role: "user" | "model"; text: string }[] = conv.lines.map((l) => ({
    role: l.from === "customer" ? "user" : "model",
    text: l.from === "mona" ? `(Mona) ${l.text}` : l.text,
  }));
  raw.push({ role: "user", text: message });
  // The API wants the first turn to be the customer's; drop any leading model lines left after trimming.
  while (raw.length && raw[0].role !== "user") raw.shift();

  // Merge consecutive turns of the same role so user/model always alternate cleanly.
  const contents: Content[] = [];
  for (const item of raw) {
    const prev = contents[contents.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts = [...(prev.parts ?? []), { text: item.text }];
    } else {
      contents.push({ role: item.role, parts: [{ text: item.text }] });
    }
  }
  return contents;
}

/** What mini already knows about this customer, for the system instruction. */
function knownFacts(conv: Conversation): string {
  const facts: string[] = [];
  if (conv.name) facts.push(`Customer's name: ${conv.name}`);
  if (conv.need) facts.push(`What they want: ${conv.need}`);
  if (conv.order) {
    const o = conv.order;
    facts.push(
      `They sent the order form on the site: name ${o.name}; service ${o.service}; budget ${o.budget}; description: ${o.message}`,
    );
  }
  return facts.length ? `# What you already know about this customer\n${facts.join("\n")}` : "";
}

async function generateWithFallback(
  preferredEnv: "GEMINI_SUMMARY_MODEL" | undefined,
  contents: Content[] | string,
  config: GenerateContentConfig,
) {
  const models = modelCandidates(preferredEnv);
  let lastErr: unknown;
  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      return await genai().models.generateContent({
        model,
        contents,
        config: { ...config, abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
      });
    } catch (err) {
      lastErr = err;
      if (i === models.length - 1 || !isTransientModelError(err)) throw err;
      console.warn(`[mini] ${model} failed (${err instanceof Error ? err.message : err}), trying ${models[i + 1]}`);
    }
  }
  throw lastErr;
}

export const geminiBrain: Brain = {
  async reply(conv, message) {
    const facts = knownFacts(conv);
    const systemInstruction = facts ? `${MINI_SYSTEM}\n\n${facts}` : MINI_SYSTEM;
    const response = await generateWithFallback(undefined, toContents(conv, message), {
      systemInstruction,
      maxOutputTokens: 2048,
      // Chat replies don't need deep thinking; low thinking keeps them quick and within free-tier limits.
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: TURN_RESPONSE_SCHEMA,
    });
    const raw = response.text?.trim();
    if (!raw) {
      throw new Error(`mini had no usable reply (finishReason: ${response.candidates?.[0]?.finishReason})`);
    }
    return TurnSchema.parse(JSON.parse(raw));
  },

  async summarize(conv, reason) {
    const transcript = conv.lines
      .map((l) => `${l.from === "customer" ? "مشتری" : l.from === "mona" ? "مونا" : "mini"}: ${l.text}`)
      .join("\n");
    const response = await generateWithFallback(
      "GEMINI_SUMMARY_MODEL",
      `Reason for hand-off: ${reason}\n${knownFacts(conv)}\n\nConversation:\n${transcript}`,
      {
        systemInstruction:
          "You write short hand-off notes in Persian for Mona, a freelance web, bot and app developer. Her assistant mini " +
          "has passed a customer conversation to her. In at most five short plain-text lines (no markdown): who the " +
          "customer is, what they want to build, exactly what they asked that needs Mona, and a suggested next step. " +
          "Use only what is in the conversation.",
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    );
    const text = response.text?.trim();
    if (!text) throw new Error("no summary");
    return text;
  },
};
