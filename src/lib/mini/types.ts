export type Handoff = "none" | "price" | "expert" | "human" | "unsure";

/** One line of a conversation. "mona" lines are Mona's own replies, relayed by the bot. */
export type Line = { from: "customer" | "mini" | "mona"; text: string };

/** An order sent from the site's form, kept so mini can pick up the conversation in Telegram. */
export type SavedOrder = {
  name: string;
  contact: string;
  service: string;
  budget: string;
  message: string;
};

/** What mini remembers about one customer chat. */
export type Conversation = {
  name: string | null;
  need: string | null;
  lines: Line[];
  /** While Mona is answering (epoch ms): customer messages go straight to her, mini stays quiet. */
  handoffUntil: number | null;
  order: SavedOrder | null;
};

export const emptyConversation = (): Conversation => ({
  name: null,
  need: null,
  lines: [],
  handoffUntil: null,
  order: null,
});

/** What mini's brain returns for each customer message. */
export type MiniTurn = {
  reply: string;
  handoff: Handoff;
  customer_name: string | null;
  need: string | null;
};

export interface Store {
  getConversation(chatId: number): Promise<Conversation>;
  saveConversation(chatId: number, conv: Conversation): Promise<void>;
  saveOrder(id: string, order: SavedOrder): Promise<void>;
  getOrder(id: string): Promise<SavedOrder | null>;
  /** Remembers which customer a message in Mona's chat belongs to, so her reply reaches them. */
  linkOwnerMessage(ownerMessageId: number, customerChatId: number): Promise<void>;
  customerForOwnerMessage(ownerMessageId: number): Promise<number | null>;
  /** True the first time an update id is seen (Telegram retries deliveries). */
  firstDelivery(updateId: number): Promise<boolean>;
  /** Counts a customer's AI replies today; returns the new count. */
  countReply(chatId: number): Promise<number>;
}
