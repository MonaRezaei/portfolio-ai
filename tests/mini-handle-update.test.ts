import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Brain } from "@/lib/mini/brain";
import { handleUpdate, TEXT, type Bot, type Deps, type TgMessage } from "@/lib/mini/handle-update";
import { memoryStore } from "@/lib/mini/store";
import type { MiniTurn, Store } from "@/lib/mini/types";

const OWNER = 1000;
const CUSTOMER = 2000;

type Sent = { chatId: number; text: string; id: number };

function setup() {
  let nextId = 1;
  const sent: Sent[] = [];
  const copies: { from: number; message: number; to: number }[] = [];
  const reactions: number[] = [];
  const bot: Bot = {
    send: async (chatId, text) => {
      const id = nextId++;
      sent.push({ chatId, text, id });
      return id;
    },
    copy: async (from, message, to) => {
      copies.push({ from, message, to });
      return nextId++;
    },
    typing: async () => {},
    react: async (_chat, messageId) => {
      reactions.push(messageId);
    },
  };
  const turn: MiniTurn = { reply: "سلام! چه کمکی از دستم برمیاد؟", handoff: "none", customer_name: null, need: null };
  const brain = {
    reply: vi.fn<Brain["reply"]>(async () => turn),
    summarize: vi.fn<Brain["summarize"]>(async () => "خلاصه برای مونا"),
  };
  const store: Store = memoryStore();
  let clock = Date.UTC(2026, 11, 13, 10);
  const deps: Deps = { store, brain, bot, ownerChatId: OWNER, now: () => clock };
  let updateId = 1;
  const msg = (chatId: number, text?: string, extra: Partial<TgMessage> = {}): TgMessage => ({
    message_id: nextId++,
    chat: { id: chatId, type: "private" },
    from: { first_name: "Sara", username: "sara_shop" },
    text,
    ...extra,
  });
  const deliver = (m: TgMessage) => handleUpdate({ update_id: updateId++, message: m }, deps);
  const to = (chatId: number) => sent.filter((s) => s.chatId === chatId);
  return {
    deps, store, brain, turn, sent, copies, reactions, msg, deliver, to,
    advance: (ms: number) => { clock += ms; },
  };
}

describe("mini", () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => {
    t = setup();
  });

  it("greets a customer who opens the bot from the site's consultation button", async () => {
    await t.deliver(t.msg(CUSTOMER, "/start consult"));
    expect(t.to(CUSTOMER).map((s) => s.text)).toEqual([TEXT.greeting]);
    expect(t.brain.reply).not.toHaveBeenCalled();
  });

  it("picks up an order sent from the site's form", async () => {
    await t.store.saveOrder("abc", { name: "سارا", contact: "@sara", service: "سایت", budget: "-", message: "یه فروشگاه" });
    await t.deliver(t.msg(CUSTOMER, "/start oabc"));
    expect(t.to(CUSTOMER)[0].text).toBe(TEXT.greetingOrder("سارا", "سایت"));
    const conv = await t.store.getConversation(CUSTOMER);
    expect(conv.name).toBe("سارا");
    expect(conv.order?.message).toBe("یه فروشگاه");
  });

  it("answers ordinary questions itself and remembers the name and need", async () => {
    t.turn.customer_name = "سارا";
    t.turn.need = "سایت فروشگاهی برای لباس";
    await t.deliver(t.msg(CUSTOMER, "سلام، سارا هستم، یه سایت فروشگاهی می‌خوام"));
    expect(t.to(CUSTOMER).map((s) => s.text)).toEqual([t.turn.reply]);
    expect(t.to(OWNER)).toHaveLength(0);
    const conv = await t.store.getConversation(CUSTOMER);
    expect(conv.name).toBe("سارا");
    expect(conv.need).toBe("سایت فروشگاهی برای لباس");
    expect(conv.lines.map((l) => l.from)).toEqual(["customer", "mini"]);
  });

  it("hands price questions to Mona with a note she can reply to", async () => {
    t.turn.handoff = "price";
    t.turn.reply = "قیمت رو خود مونا همین‌جا بهتون می‌گه.";
    await t.deliver(t.msg(CUSTOMER, "یه سایت ساده چقدر خرج داره؟"));
    expect(t.to(CUSTOMER).map((s) => s.text)).toEqual([t.turn.reply]);
    const [note] = t.to(OWNER);
    expect(note.text).toContain("بحث مالی");
    expect(note.text).toContain(`#c${CUSTOMER}`);
    expect(note.text).toContain("خلاصه برای مونا");
    expect(t.brain.summarize).toHaveBeenCalledWith(expect.anything(), "price");
    expect(await t.store.customerForOwnerMessage(note.id)).toBe(CUSTOMER);
  });

  it("while Mona is answering, passes customer messages to her and stays quiet", async () => {
    t.turn.handoff = "human";
    await t.deliver(t.msg(CUSTOMER, "می‌خوام با خود مونا حرف بزنم"));
    t.brain.reply.mockClear();
    await t.deliver(t.msg(CUSTOMER, "منتظرم"));
    expect(t.brain.reply).not.toHaveBeenCalled();
    const last = t.to(OWNER).at(-1)!;
    expect(last.text).toContain("منتظرم");
    expect(await t.store.customerForOwnerMessage(last.id)).toBe(CUSTOMER);
  });

  it("relays Mona's reply to the customer and gives the chat back to mini on /done", async () => {
    t.turn.handoff = "expert";
    await t.deliver(t.msg(CUSTOMER, "دیتابیس پروژه‌ام چی باشه؟"));
    const note = t.to(OWNER)[0];

    const reply = t.msg(OWNER, "سلام سارا، برای پروژه‌ی شما Postgres خوبه.", { reply_to_message: { message_id: note.id } });
    await t.deliver(reply);
    expect(t.to(CUSTOMER).at(-1)!.text).toBe("سلام سارا، برای پروژه‌ی شما Postgres خوبه.");
    expect(t.reactions).toEqual([reply.message_id]);
    expect((await t.store.getConversation(CUSTOMER)).lines.at(-1)).toEqual({ from: "mona", text: reply.text });

    await t.deliver(t.msg(OWNER, "/done", { reply_to_message: { message_id: note.id } }));
    t.turn.handoff = "none";
    t.brain.reply.mockClear();
    await t.deliver(t.msg(CUSTOMER, "ممنون، یه سؤال دیگه"));
    expect(t.brain.reply).toHaveBeenCalledOnce();
  });

  it("gives the chat back to mini on its own a day after Mona's last message", async () => {
    t.turn.handoff = "human";
    await t.deliver(t.msg(CUSTOMER, "با مونا کار دارم"));
    t.turn.handoff = "none";
    t.advance(25 * 60 * 60 * 1000);
    t.brain.reply.mockClear();
    await t.deliver(t.msg(CUSTOMER, "سلام دوباره"));
    expect(t.brain.reply).toHaveBeenCalledOnce();
  });

  it("finds the customer from the #c tag when the link is gone", async () => {
    const reply = t.msg(OWNER, "سلام!", { reply_to_message: { message_id: 999, text: `مشتری: سارا #c${CUSTOMER}` } });
    await t.deliver(reply);
    expect(t.to(CUSTOMER).map((s) => s.text)).toEqual(["سلام!"]);
  });

  it("tells Mona how to reply when she writes without replying, or replies to an unknown message", async () => {
    await t.deliver(t.msg(OWNER, "سلام"));
    await t.deliver(t.msg(OWNER, "سلام", { reply_to_message: { message_id: 999, text: "چیز دیگه" } }));
    expect(t.to(OWNER).map((s) => s.text)).toEqual([TEXT.ownerHelp, TEXT.ownerUnknown]);
  });

  it("passes the customer to Mona when the brain fails", async () => {
    t.brain.reply.mockRejectedValueOnce(new Error("API down"));
    await t.deliver(t.msg(CUSTOMER, "سلام"));
    expect(t.to(CUSTOMER).map((s) => s.text)).toEqual([TEXT.failed]);
    expect(t.to(OWNER)[0].text).toContain("mini نتونست جواب بده");
  });

  it("still notifies Mona when the summary fails", async () => {
    t.turn.handoff = "price";
    t.brain.summarize.mockRejectedValueOnce(new Error("API down"));
    await t.deliver(t.msg(CUSTOMER, "تخفیف می‌دید؟"));
    expect(t.to(OWNER)[0].text).toContain("«تخفیف می‌دید؟»");
  });

  it("asks for text when a customer sends a photo", async () => {
    await t.deliver(t.msg(CUSTOMER, undefined));
    expect(t.to(CUSTOMER).map((s) => s.text)).toEqual([TEXT.textOnly]);
    expect(t.brain.reply).not.toHaveBeenCalled();
  });

  it("hands over after too many messages in a day", async () => {
    for (let i = 0; i < 41; i++) await t.deliver(t.msg(CUSTOMER, `پیام ${i}`));
    expect(t.brain.reply).toHaveBeenCalledTimes(40);
    expect(t.to(CUSTOMER).at(-1)!.text).toBe(TEXT.limit);
    expect(t.to(OWNER)[0].text).toContain("پیام‌های زیادی");
  });

  it("ignores repeated deliveries and group chats", async () => {
    const m = t.msg(CUSTOMER, "سلام");
    await handleUpdate({ update_id: 77, message: m }, t.deps);
    await handleUpdate({ update_id: 77, message: m }, t.deps);
    await t.deliver({ ...t.msg(-500, "سلام"), chat: { id: -500, type: "group" } });
    expect(t.brain.reply).toHaveBeenCalledOnce();
  });
});
