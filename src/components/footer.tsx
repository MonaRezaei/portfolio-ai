import { useTranslations } from "next-intl";
import { site } from "@/lib/site";
import { GitHubIcon, MailIcon, TelegramIcon, WhatsAppIcon } from "./icons";

export function Footer() {
  const t = useTranslations();

  const links = [
    { href: site.github, label: t("contact.github"), Icon: GitHubIcon, show: true },
    { href: `mailto:${site.email}`, label: t("contact.email"), Icon: MailIcon, show: true },
    { href: `https://t.me/${site.telegram}`, label: t("contact.telegram"), Icon: TelegramIcon, show: !!site.telegram },
    { href: `https://wa.me/${site.whatsapp}`, label: t("contact.whatsapp"), Icon: WhatsAppIcon, show: !!site.whatsapp },
  ].filter((l) => l.show);

  return (
    <footer className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-28 pt-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-sm text-ink-soft">{t("footer.rights", { year: new Date().getFullYear() })}</p>
      <ul className="flex flex-wrap gap-2">
        {links.map(({ href, label, Icon }) => (
          <li key={label}>
            <a
              href={href}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="lift flex items-center gap-2 rounded-full px-3 py-2 text-sm hover:bg-canvas-deep"
            >
              <Icon className="size-5" />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
