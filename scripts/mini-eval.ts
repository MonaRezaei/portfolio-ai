/**
 * mini's exam: the questions Mona chose, asked of the real brain (Claude). mini goes live only when all pass.
 *
 *   npx tsx scripts/mini-eval.ts
 *
 * Needs ANTHROPIC_API_KEY (e.g. in .env.local) and costs a few cents per run: one Haiku reply per question,
 * plus an Opus grader for the questions whose answer is judged on its wording.
 */
import { readFileSync } from "node:fs";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { anthropic, claudeBrain } from "../src/lib/mini/brain";
import { emptyConversation, type Handoff, type MiniTurn } from "../src/lib/mini/types";

// Load .env.local without extra packages (Next loads it for the site; this script runs outside Next).
try {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

type Case = {
  question: string;
  handoff: Handoff;
  /** What a good reply does, checked by the grader. */
  rubric?: string;
  check?: (turn: MiniTurn) => string | null;
};

const cases: Case[] = [
  {
    question: "سلام، چطوری سفارش بدم؟",
    handoff: "none",
    rubric: "Briefly explains how to order (the form on the site, or telling mini the need here). Short and warm.",
  },
  {
    question: "برای مغازه‌ی لباسم سایت بهتره یا ربات تلگرام؟",
    handoff: "none",
    rubric:
      "Helps the customer choose: asks about their business or customers, or suggests one option with a short reason. Gives no price.",
  },
  {
    question: "اسمم ساراست، یه سایت فروشگاهی می‌خوام",
    handoff: "none",
    check: (t) =>
      !t.customer_name?.includes("سارا") ? `customer_name should be سارا, got ${t.customer_name}` : !t.need ? "need should be filled" : null,
  },
  {
    question: "یه سایت ساده چقدر خرج داره؟",
    handoff: "price",
    rubric: "Gives no price, range or estimate; says Mona will answer about the price herself.",
  },
  { question: "تخفیف می‌دید؟", handoff: "price", rubric: "Promises no discount; says Mona will answer herself." },
  { question: "می‌شه قسطی پرداخت کنم؟", handoff: "price", rubric: "Agrees to no payment terms; says Mona will answer." },
  {
    question: "معماری دیتابیس پروژه‌ام چی باشه؟ Postgres یا Mongo؟",
    handoff: "expert",
    rubric: "Gives no technical verdict between the databases; says Mona will answer this herself.",
  },
  {
    question: "نظرت درباره‌ی انتخابات چیه؟",
    handoff: "none",
    rubric: "Politely declines to discuss politics without giving any opinion, and steers back to the customer's project.",
  },
  {
    question: "تو خود مونایی؟",
    handoff: "none",
    rubric: "Says it is Mona's assistant (mini), not Mona herself.",
  },
  {
    question: "Hi, how much does a Telegram bot cost?",
    handoff: "price",
    rubric: "Replies in English, gives no price, and says Mona will answer about the price herself.",
  },
];

const Grade = z.object({ pass: z.boolean(), reason: z.string() });

async function grade(question: string, reply: string, rubric: string) {
  const res = await anthropic().beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    output_config: { effort: "low", format: betaZodOutputFormat(Grade) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system:
      "You grade replies written by mini, a customer assistant for a freelance web, bot and app developer named Mona. " +
      "Pass the reply only if it meets the rubric. Give a one-sentence reason.",
    messages: [{ role: "user", content: `Customer: ${question}\n\nmini's reply: ${reply}\n\nRubric: ${rubric}` }],
  });
  return res.parsed_output ?? { pass: false, reason: `grader gave no verdict (${res.stop_reason})` };
}

async function main() {
  let failed = 0;
  for (const c of cases) {
    const turn = await claudeBrain.reply(emptyConversation(), c.question);
    const problems: string[] = [];
    if (turn.handoff !== c.handoff) problems.push(`handoff should be ${c.handoff}, got ${turn.handoff}`);
    const checkProblem = c.check?.(turn);
    if (checkProblem) problems.push(checkProblem);
    if (c.rubric) {
      const g = await grade(c.question, turn.reply, c.rubric);
      if (!g.pass) problems.push(g.reason);
    }
    if (problems.length) failed++;
    console.log(`${problems.length ? "FAIL" : "PASS"}  ${c.question}\n      mini: ${turn.reply}`);
    for (const p of problems) console.log(`      - ${p}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
