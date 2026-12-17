import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/telegram/route";

const update = JSON.stringify({ update_id: 1, message: { message_id: 1, chat: { id: 5, type: "private" }, text: "hi" } });
const post = (secret?: string) =>
  POST(
    new Request("http://localhost/api/telegram", {
      method: "POST",
      body: update,
      headers: secret ? { "x-telegram-bot-api-secret-token": secret } : {},
    }),
  );

describe("Telegram webhook", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("refuses requests without Telegram's secret", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "s3cret");
    expect((await post()).status).toBe(403);
    expect((await post("wrong")).status).toBe(403);
  });

  it("refuses everything while no secret is configured", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    expect((await post("")).status).toBe(403);
  });
});
