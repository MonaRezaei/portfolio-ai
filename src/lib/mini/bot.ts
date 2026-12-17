import "server-only";
import { callTelegram } from "@/lib/telegram";
import type { Bot } from "./handle-update";

/** mini's Bot API calls, through the same Telegram client the order form uses. Messages are plain text. */
export const telegramBot: Bot = {
  async send(chatId, text) {
    const r = await callTelegram<{ message_id: number }>("sendMessage", {
      chat_id: chatId,
      text,
      link_preview_options: { is_disabled: true },
    });
    return r?.message_id ?? null;
  },
  async copy(fromChatId, messageId, toChatId) {
    const r = await callTelegram<{ message_id: number }>("copyMessage", {
      chat_id: toChatId,
      from_chat_id: fromChatId,
      message_id: messageId,
    });
    return r?.message_id ?? null;
  },
  async typing(chatId) {
    await callTelegram("sendChatAction", { chat_id: chatId, action: "typing" });
  },
  async react(chatId, messageId) {
    await callTelegram("setMessageReaction", {
      chat_id: chatId,
      message_id: messageId,
      reaction: [{ type: "emoji", emoji: "👍" }],
    });
  },
};
