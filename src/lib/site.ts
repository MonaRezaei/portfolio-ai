export const site = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://portfolio-ai.vercel.app",
  github: "https://github.com/MonaRezaei",
  email: "mona.rezaei74@gmail.com",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
  telegram: process.env.NEXT_PUBLIC_TELEGRAM_USERNAME ?? "",
};

export const services = ["website", "bot", "app", "other"] as const;
export type Service = (typeof services)[number];
