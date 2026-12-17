import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ProxyAgent, fetch as undiciFetch } from "undici";
import { z } from "zod";
import { MINI_SYSTEM } from "./prompt";
import type { Conversation, Handoff, MiniTurn } from "./types";

// Two brains, as planned: a cheap, quick one talks to customers; a careful one writes Mona's hand-off notes.
const CUSTOMER_MODEL = "claude-haiku-5-5";
const OWNER_MODEL = "claude-opus-5-5";

const TurnSchema = z.object({
  reply: z.string(),
  handoff: z.enum(["none", "price", "expert", "human", "unsure"]),
  customer_name: z.string().nullable(),
  need: z.string().nullable(),
});

/**
 * The Claude client (reads ANTHROPIC_API_KEY). If a local HTTP proxy is set (ANTHROPIC_PROXY, or the
 * TELEGRAM_PROXY used for the bot), requests go through it; otherwise, as on Vercel, they go out directly.
 */
function makeClient() {
  const proxy = process.env.ANTHROPIC_PROXY || process.env.TELEGRAM_PROXY;
  if (!proxy) return new Anthropic();
  const dispatcher = new ProxyAgent(proxy);
  const viaProxy = (url: string | URL | Request, init?: RequestInit) =>
    undiciFetch(url as string, { ...(init as object), dispatcher });
  return new Anthropic({ fetch: viaProxy as unknown as typeof fetch });
}

let client: Anthropic | null = null;
export const anthropic = () => (client ??= makeClient());

export interface Brain {
  reply(conv: Conversation, message: string): Promise<MiniTurn>;
  summarize(conv: Conversation, reason: Handoff): Promise<string>;
}

/** The conversation so far plus the new message, as Messages API turns. */
function toMessages(conv: Conversation, message: string): Anthropic.MessageParam[] {
  const turns: Anthropic.MessageParam[] = conv.lines.map((l) =>
    l.from === "customer"
      ? { role: "user", content: l.text }
      : { role: "assistant", content: l.from === "mona" ? `(Mona) ${l.text}` : l.text },
  );
  turns.push({ role: "user", content: message });
  // The API wants the first turn to be the customer's; drop any leading assistant lines left after trimming.
  while (turns.length && turns[0].role !== "user") turns.shift();
  return turns;
}

/** What mini already knows about this customer, for the system prompt. */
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

export const claudeBrain: Brain = {
  async reply(conv, message) {
    const facts = knownFacts(conv);
    const response = await anthropic().messages.parse({
      model: CUSTOMER_MODEL,
      max_tokens: 4000,
      // Chat replies don't need deep thinking; low effort keeps them quick and cheap.
      output_config: { effort: "low", format: zodOutputFormat(TurnSchema) },
      system: facts ? [{ type: "text", text: MINI_SYSTEM }, { type: "text", text: facts }] : MINI_SYSTEM,
      messages: toMessages(conv, message),
    });
    // A declined or cut-off reply goes to Mona rather than leaving the customer without an answer.
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      throw new Error(`mini had no usable reply (stop_reason: ${response.stop_reason})`);
    }
    return response.parsed_output;
  },

  async summarize(conv, reason) {
    const transcript = conv.lines
      .map((l) => `${l.from === "customer" ? "مشتری" : l.from === "mona" ? "مونا" : "mini"}: ${l.text}`)
      .join("\n");
    const response = await anthropic().beta.messages.create({
      model: OWNER_MODEL,
      max_tokens: 8000,
      output_config: { effort: "medium" },
      // If the model declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system:
        "You write short hand-off notes in Persian for Mona, a freelance web, bot and app developer. Her assistant mini " +
        "has passed a customer conversation to her. In at most five short plain-text lines (no markdown): who the " +
        "customer is, what they want to build, exactly what they asked that needs Mona, and a suggested next step. " +
        "Use only what is in the conversation.",
      messages: [
        {
          role: "user",
          content: `Reason for hand-off: ${reason}\n${knownFacts(conv)}\n\nConversation:\n${transcript}`,
        },
      ],
    });
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    if (response.stop_reason === "refusal" || !text) throw new Error("no summary");
    return text;
  },
};
