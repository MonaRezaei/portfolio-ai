import fa from "../../../messages/fa.json";

/**
 * What mini knows about Mona's work, built from the site's own Persian copy (messages/fa.json), so editing the
 * site's services, process or FAQ also updates mini. Plain text, stable between requests.
 */
export function buildKnowledge(): string {
  const services = Object.values(fa.services.items)
    .map((s) => `- ${s.title}: ${s.body}\n  امکانات: ${s.features.join("، ")}`)
    .join("\n");
  const steps = fa.process.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.body}`).join("\n");
  const faq = fa.faq.items.map((f) => `- سؤال: ${f.q}\n  جواب: ${f.a}`).join("\n");
  const order = fa.order;
  const budgets = Object.values(order.budgetOptions).join("، ");

  return [
    "## خدمات",
    services,
    "",
    "## روند همکاری",
    steps,
    "",
    "## سؤال‌های رایج (جواب‌های رسمی)",
    faq,
    "",
    "## ثبت سفارش",
    `مشتری در سایت (https://mona-rezaei.vercel.app/fa#order) بخش «${order.title}» رو پر می‌کنه:`,
    `${order.name}، ${order.contact} (${order.contactHint})، ${order.service}، ${order.budget} (گزینه‌ها: ${budgets})، ${order.message}.`,
    order.body,
    "یا می‌تونه همین‌جا در تلگرام نیازش رو بگه تا مونا خودش پیگیری کنه.",
  ].join("\n");
}
