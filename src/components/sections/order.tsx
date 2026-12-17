import { useTranslations } from "next-intl";
import { site, telegramConsultUrl } from "@/lib/site";
import { MailIcon, TelegramIcon, WhatsAppIcon } from "../icons";
import { OrderForm } from "../order-form";

export function Order() {
  const t = useTranslations();

  const direct = [
    telegramConsultUrl && { href: telegramConsultUrl, label: t("contact.telegram"), Icon: TelegramIcon },
    site.whatsapp && { href: `https://wa.me/${site.whatsapp}`, label: t("contact.whatsapp"), Icon: WhatsAppIcon },
    { href: `mailto:${site.email}`, label: t("contact.email"), Icon: MailIcon },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof MailIcon }[];

  return (
    <section id="order" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="relative grid gap-12 overflow-hidden rounded-[2.5rem] bg-night p-8 text-white dark:ring-1 dark:ring-white/10 sm:p-12 lg:grid-cols-[1fr_1.4fr]">
        <div aria-hidden="true" className="absolute -bottom-20 -start-20 size-64 rounded-full bg-brand/60" />
        <div className="relative">
          <h2 className="text-5xl sm:text-6xl">{t("order.title")}</h2>
          <p className="mt-5 max-w-[45ch] text-lg text-white/80">{t("order.body")}</p>
          <p className="mt-10 font-medium">{t("order.direct")}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {direct.map(({ href, label, Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="lift flex items-center gap-2 rounded-full border-2 border-white/30 px-4 py-2 hover:border-white"
                >
                  <Icon className="size-5" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative">
          <OrderForm />
        </div>
      </div>
    </section>
  );
}
