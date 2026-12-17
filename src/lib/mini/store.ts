import { Redis } from "@upstash/redis";
import { emptyConversation, type Conversation, type SavedOrder, type Store } from "./types";

const DAY = 24 * 60 * 60;
const CONVERSATION_TTL = 30 * DAY; // a chat is forgotten 30 days after its last message
const ORDER_TTL = 30 * DAY;
const LINK_TTL = 30 * DAY;
const MAX_LINES = 30; // older lines are dropped; the name and need stay

function trim(conv: Conversation): Conversation {
  return { ...conv, lines: conv.lines.slice(-MAX_LINES) };
}

const today = () => new Date().toISOString().slice(0, 10);

/** Upstash Redis, as set up from Vercel's Marketplace (KV_REST_API_*) or Upstash directly (UPSTASH_REDIS_REST_*). */
function redisStore(redis: Redis): Store {
  return {
    async getConversation(chatId) {
      return (await redis.get<Conversation>(`mini:conv:${chatId}`)) ?? emptyConversation();
    },
    async saveConversation(chatId, conv) {
      await redis.set(`mini:conv:${chatId}`, trim(conv), { ex: CONVERSATION_TTL });
    },
    async saveOrder(id, order) {
      await redis.set(`mini:order:${id}`, order, { ex: ORDER_TTL });
    },
    async getOrder(id) {
      return redis.get<SavedOrder>(`mini:order:${id}`);
    },
    async linkOwnerMessage(ownerMessageId, customerChatId) {
      await redis.set(`mini:link:${ownerMessageId}`, customerChatId, { ex: LINK_TTL });
    },
    async customerForOwnerMessage(ownerMessageId) {
      return redis.get<number>(`mini:link:${ownerMessageId}`);
    },
    async firstDelivery(updateId) {
      return (await redis.set(`mini:update:${updateId}`, 1, { nx: true, ex: DAY })) === "OK";
    },
    async countReply(chatId) {
      const key = `mini:count:${chatId}:${today()}`;
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, DAY);
      return n;
    },
  };
}

/** In-memory store for local development and tests. Lost on restart; never used on Vercel. */
export function memoryStore(): Store {
  const convs = new Map<number, Conversation>();
  const orders = new Map<string, SavedOrder>();
  const links = new Map<number, number>();
  const updates = new Set<number>();
  const counts = new Map<string, number>();
  return {
    async getConversation(chatId) {
      return structuredClone(convs.get(chatId)) ?? emptyConversation();
    },
    async saveConversation(chatId, conv) {
      convs.set(chatId, structuredClone(trim(conv)));
    },
    async saveOrder(id, order) {
      orders.set(id, order);
    },
    async getOrder(id) {
      return orders.get(id) ?? null;
    },
    async linkOwnerMessage(ownerMessageId, customerChatId) {
      links.set(ownerMessageId, customerChatId);
    },
    async customerForOwnerMessage(ownerMessageId) {
      return links.get(ownerMessageId) ?? null;
    },
    async firstDelivery(updateId) {
      if (updates.has(updateId)) return false;
      updates.add(updateId);
      return true;
    },
    async countReply(chatId) {
      const key = `${chatId}:${today()}`;
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      return n;
    },
  };
}

let shared: Store | null = null;

/** The store for this deployment: Upstash when configured, otherwise memory (local development only). */
export function getStore(): Store {
  if (shared) return shared;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    shared = redisStore(new Redis({ url, token }));
  } else {
    if (process.env.VERCEL) console.error("[mini] Upstash is not configured; using memory, which forgets between requests");
    shared = memoryStore();
  }
  return shared;
}
