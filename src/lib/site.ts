export const site = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://mona-rezaei.vercel.app",
  github: "https://github.com/MonaRezaei",
  /** GitHub Pages root; each project's live demo is at `${pages}/${repo}/` */
  pages: "https://monarezaei.github.io",
  email: "mona.rezaei74@gmail.com",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
  telegram: process.env.NEXT_PUBLIC_TELEGRAM_USERNAME ?? "",
  /** Username of the Telegram bot where mini, the assistant, answers customers (without @). */
  bot: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "",
};

export const services = ["website", "bot", "app", "other"] as const;
export type Service = (typeof services)[number];
