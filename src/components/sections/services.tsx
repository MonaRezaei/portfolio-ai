import { useTranslations } from "next-intl";
import { BotIcon, BrowserIcon, CheckIcon, PhoneIcon } from "../icons";
import { ServiceLink } from "../service-link";

const items = [
  {
    id: "website",
    Icon: BrowserIcon,
    box: "bg-brand text-white",
    badge: "bg-white text-brand",
    button: "bg-white text-brand hover:bg-white/85",
    offset: "",
  },
  {
    id: "bot",
    Icon: BotIcon,
    box: "bg-support text-night",
    badge: "bg-night text-support",
    button: "bg-night text-white hover:bg-brand-strong",
    offset: "md:mt-16",
  },
  {
    id: "app",
    Icon: PhoneIcon,
    box: "bg-highlight text-night",
    badge: "bg-night text-highlight",
    button: "bg-night text-white hover:bg-brand-strong",
    offset: "md:mt-8",
  },
] as const;

export function Services() {
  const t = useTranslations("services");

  return (
    <section id="services" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <h2 className="text-5xl sm:text-6xl">{t("title")}</h2>
      <div className="mt-12 grid items-start gap-6 md:grid-cols-3">
        {items.map(({ id, Icon, box, badge, button, offset }) => (
          <article key={id} className={`flex flex-col rounded-[2.5rem] p-8 ${box} ${offset}`}>
            <span className={`grid size-14 place-items-center rounded-2xl ${badge}`}>
              <Icon className="size-7" />
            </span>
            <h3 className="mt-6 text-4xl">{t(`items.${id}.title`)}</h3>
            <p className="mt-3 opacity-90">{t(`items.${id}.body`)}</p>
            <ul className="mt-6 flex flex-col gap-2.5">
              {(t.raw(`items.${id}.features`) as string[]).map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <CheckIcon className="mt-1 size-5 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <ServiceLink
              service={id}
              className={`lift mt-8 self-start rounded-full px-6 py-3 font-semibold ${button}`}
            >
              {t("cta")}
            </ServiceLink>
          </article>
        ))}
      </div>
    </section>
  );
}
