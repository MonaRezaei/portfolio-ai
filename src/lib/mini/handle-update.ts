import type { Brain } from "./brain";
import type { Conversation, Handoff, Store } from "./types";

/** The few Bot API calls mini needs. Returns the sent message's id, or null if it failed. */
export interface Bot {
  send(chatId: number, text: string): Promise<number | null>;
  copy(fromChatId: number, messageId: number, toChatId: number): Promise<number | null>;
  typing(chatId: number): Promise<void>;
  react(chatId: number, messageId: number): Promise<void>;
}

export type Deps = { store: Store; brain: Brain; bot: Bot; ownerChatId: number; now?: () => number };

/** The parts of a Telegram update mini reads. */
export type TgMessage = {
  message_id: number;
  chat: { id: number; type: string };
  from?: { username?: string; first_name?: string };
  text?: string;
  reply_to_message?: { message_id: number; text?: string };
};
export type TgUpdate = { update_id: number; message?: TgMessage };

const HOUR = 60 * 60 * 1000;
const HANDOFF_HOURS = 24; // while Mona is answering, mini stays quiet; it comes back after this or on /done
const MAX_DAILY_REPLIES = 40; // AI replies per customer per day, a guard on cost and abuse
const MAX_TEXT = 2000;

const REASON: Record<Handoff | "error" | "limit", string> = {
  none: "",
  price: "بحث مالی",
  expert: "مشاوره‌ی تخصصی",
  human: "می‌خواد با خودت حرف بزنه",
  unsure: "mini جوابش رو نمی‌دونست",
  error: "mini نتونست جواب بده",
  limit: "مشتری امروز پیام‌های زیادی فرستاده",
};

export const TEXT = {
  greeting:
    "سلام! من mini هستم، دستیار مونا. درباره‌ی سایت، ربات یا اپی که لازم دارید بپرسید، یا بگید کسب‌وکارتون چیه تا کمکتون کنم انتخاب کنید.\n\nHi! I'm mini, Mona's assistant. You can write in English too.",
  greetingOrder: (name: string, service: string) =>
    `سلام ${name}! من mini هستم، دستیار مونا. درخواستتون برای «${service}» به دست مونا رسیده و ظرف ۲۴ ساعت باهاتون تماس می‌گیره. تا اون موقع اگه سؤالی دارید، همین‌جا بپرسید.`,
  textOnly: "فعلاً فقط پیام نوشتاری رو می‌تونم بخونم. لطفاً سؤالتون رو بنویسید.",
  failed: "ببخشید، الان نتونستم جواب بدم. پیامتون رو برای مونا فرستادم و خودش همین‌جا جواب می‌ده.",
  limit: "امروز پیام‌هاتون زیاد شد. پیامتون رو برای مونا فرستادم و خودش همین‌جا جواب می‌ده.",
  ownerHelp: "برای جواب دادن به یه مشتری، پیامش رو ریپلای کن. با ریپلای /done گفتگو رو به mini برمی‌گردونی.",
  ownerUnknown: "پیدا نکردم این پیام مال کدوم مشتریه. پیام‌هایی رو ریپلای کن که mini برات فرستاده.",
  ownerFailed: "پیامت به مشتری نرسید. شاید ربات رو بسته باشه.",
  ownerDone: (who: string) => `از این به بعد mini دوباره جواب ${who} رو می‌ده.`,
};

const who = (conv: Conversation, msg: TgMessage) =>
  conv.name ?? msg.from?.first_name ?? (msg.from?.username ? `@${msg.from.username}` : "مشتری");

/** "#c123" in Mona's messages: lets her reply reach the customer even if the link was lost. */
const tag = (chatId: number) => `#c${chatId}`;
const tagged = (text?: string) => {
  const m = text?.match(/#c(-?\d+)/);
  return m ? Number(m[1]) : null;
};

export async function handleUpdate(update: TgUpdate, deps: Deps): Promise<void> {
  const msg = update.message;
  if (!msg || msg.chat.type !== "private") return; // mini only talks in private chats
  if (!(await deps.store.firstDelivery(update.update_id))) return; // Telegram retried a delivery we handled
  if (msg.chat.id === deps.ownerChatId) return handleOwner(msg, deps);
  return handleCustomer(msg, deps);
}

/** Mona replies to a customer's message in her chat with the bot; the bot passes her reply on. */
async function handleOwner(msg: TgMessage, { store, bot, ownerChatId, now = Date.now }: Deps) {
  const replyTo = msg.reply_to_message;
  if (!replyTo) {
    await bot.send(ownerChatId, TEXT.ownerHelp);
    return;
  }
  const customer = (await store.customerForOwnerMessage(replyTo.message_id)) ?? tagged(replyTo.text);
  if (customer === null) {
    await bot.send(ownerChatId, TEXT.ownerUnknown);
    return;
  }
  const conv = await store.getConversation(customer);

  if (msg.text?.trim() === "/done") {
    conv.handoffUntil = null;
    await store.saveConversation(customer, conv);
    await bot.send(ownerChatId, TEXT.ownerDone(conv.name ?? "این مشتری"));
    return;
  }

  const sent = msg.text
    ? await bot.send(customer, msg.text)
    : await bot.copy(ownerChatId, msg.message_id, customer); // photos, files, voice notes
  if (sent === null) {
    await bot.send(ownerChatId, TEXT.ownerFailed);
    return;
  }
  conv.lines.push({ from: "mona", text: msg.text ?? "[فایل یا عکس]" });
  conv.handoffUntil = now() + HANDOFF_HOURS * HOUR;
  await store.saveConversation(customer, conv);
  await bot.react(ownerChatId, msg.message_id);
}

async function handleCustomer(msg: TgMessage, deps: Deps) {
  const { store, brain, bot, now = Date.now } = deps;
  const chatId = msg.chat.id;
  const conv = await store.getConversation(chatId);
  const text = msg.text?.slice(0, MAX_TEXT);

  // /start, from the site's "free consultation" button (/start consult) or after the order form (/start o<id>)
  if (text?.startsWith("/start")) {
    const payload = text.split(/\s+/)[1] ?? "";
    const order = payload.startsWith("o") ? await store.getOrder(payload.slice(1)) : null;
    let greeting = TEXT.greeting;
    if (order) {
      conv.order = order;
      conv.name ??= order.name;
      greeting = TEXT.greetingOrder(order.name, order.service);
    }
    conv.lines.push({ from: "mini", text: greeting });
    await store.saveConversation(chatId, conv);
    await bot.send(chatId, greeting);
    return;
  }

  // Mona is answering this customer: pass messages straight to her.
  if (conv.handoffUntil && conv.handoffUntil > now()) {
    const header = `پیام جدید از ${who(conv, msg)} ${tag(chatId)}:`;
    const sent = text
      ? await bot.send(deps.ownerChatId, `${header}\n${text}`)
      : await bot.copy(chatId, msg.message_id, deps.ownerChatId);
    if (sent !== null) await store.linkOwnerMessage(sent, chatId);
    if (!text && sent !== null) {
      const note = await bot.send(deps.ownerChatId, header);
      if (note !== null) await store.linkOwnerMessage(note, chatId);
    }
    conv.lines.push({ from: "customer", text: text ?? "[فایل یا عکس]" });
    await store.saveConversation(chatId, conv);
    return;
  }

  if (!text) {
    await bot.send(chatId, TEXT.textOnly);
    return;
  }

  if ((await store.countReply(chatId)) > MAX_DAILY_REPLIES) {
    conv.lines.push({ from: "customer", text });
    await handOff(conv, msg, "limit", TEXT.limit, deps);
    return;
  }

  await bot.typing(chatId);
  let turn;
  try {
    turn = await brain.reply(conv, text);
  } catch (err) {
    console.error("[mini] reply failed", err);
    conv.lines.push({ from: "customer", text });
    await handOff(conv, msg, "error", TEXT.failed, deps);
    return;
  }

  conv.lines.push({ from: "customer", text });
  if (turn.customer_name) conv.name = turn.customer_name;
  if (turn.need) conv.need = turn.need;

  if (turn.handoff !== "none") {
    await handOff(conv, msg, turn.handoff, turn.reply, deps);
    return;
  }
  conv.lines.push({ from: "mini", text: turn.reply });
  await store.saveConversation(chatId, conv);
  await bot.send(chatId, turn.reply);
}

/** Tells the customer Mona will answer, and sends Mona a note she can reply to. */
async function handOff(
  conv: Conversation,
  msg: TgMessage,
  reason: Handoff | "error" | "limit",
  replyToCustomer: string,
  { store, brain, bot, ownerChatId, now = Date.now }: Deps,
) {
  const chatId = msg.chat.id;
  conv.lines.push({ from: "mini", text: replyToCustomer });
  conv.handoffUntil = now() + HANDOFF_HOURS * HOUR;
  await store.saveConversation(chatId, conv);
  await bot.send(chatId, replyToCustomer);

  let summary: string;
  try {
    summary = await brain.summarize(conv, reason === "error" || reason === "limit" ? "unsure" : reason);
  } catch (err) {
    console.error("[mini] summary failed", err);
    summary = conv.need ? `نیاز: ${conv.need}` : "(خلاصه آماده نشد؛ گفتگو رو از آخرین پیام‌ها ببین.)";
  }
  const lastCustomer = [...conv.lines].reverse().find((l) => l.from === "customer")?.text ?? "";
  const username = msg.from?.username ? ` @${msg.from.username}` : "";
  const note = [
    `mini یه گفتگو رو بهت سپرد: ${REASON[reason]}`,
    `مشتری: ${who(conv, msg)}${username} ${tag(chatId)}`,
    "",
    summary,
    "",
    `آخرین پیام: «${lastCustomer}»`,
    "",
    "برای جواب، همین پیام رو ریپلای کن. آخر کار با ریپلای /done گفتگو رو به mini برگردون.",
  ].join("\n");
  const sent = await bot.send(ownerChatId, note);
  if (sent !== null) await store.linkOwnerMessage(sent, chatId);
}
