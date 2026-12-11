import { useTranslations } from "next-intl";
import type { DealCard } from "@/components/ui/card-deal";
import { DealSection } from "../deal-section";
import { BotIcon, BrowserIcon, CheckIcon, PhoneIcon } from "../icons";

// Each card keeps its own colors when it has landed; while it flies in, CardDeal
// fills it with the brand green through --deal-bg / --deal-ink / --deal-mute.
const items = [
  { id: "website", Icon: BrowserIcon, bg: "var(--color-brand)", ink: "#ffffff" },
  { id: "bot", Icon: BotIcon, bg: "var(--color-support)", ink: "var(--color-night)" },
  { id: "app", Icon: PhoneIcon, bg: "var(--color-highlight)", ink: "var(--color-night)" },
] as const;

export function Services() {
  const t = useTranslations("services");

  const cards: DealCard[] = items.map(({ id, Icon, bg, ink }) => {
    const title = t(`items.${id}.title`);
    const body = t(`items.${id}.body`);
    const features = t.raw(`items.${id}.features`) as string[];
    return {
      label: `${title}: ${body} (${t("cta")})`,
      href: "#order",
      // OrderForm preselects this service when a link with this attribute is clicked
      linkData: { "data-select-service": id },
      content: (
        // cqw = 1% of the card's width, so the type scales with the card
        <div
          className="h-full w-full [container-type:size]"
          style={{ background: `var(--deal-bg, ${bg})`, color: `var(--deal-ink, ${ink})` }}
        >
          <div className="flex h-full flex-col p-[7cqw]">
            <span
              className="grid size-[14cqw] place-items-center rounded-[4cqw]"
              style={{ background: `var(--deal-ink, ${ink})`, color: `var(--deal-bg, ${bg})` }}
            >
              <Icon className="size-[7cqw]" />
            </span>
            <h3 className="mt-[5cqw] text-[10cqw] leading-tight">{title}</h3>
            <p className="mt-[2cqw] text-[4.4cqw] leading-relaxed opacity-90">{body}</p>
            <ul className="mt-[4cqw] flex flex-col gap-[2cqw] text-[4.2cqw]">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-[2.5cqw]">
                  <CheckIcon className="mt-[1cqw] size-[4.6cqw] shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <span
              className="mt-auto self-start rounded-full px-[6cqw] py-[3cqw] text-[4.4cqw] font-semibold"
              style={{ background: `var(--deal-ink, ${ink})`, color: `var(--deal-bg, ${bg})` }}
            >
              {t("cta")}
            </span>
          </div>
        </div>
      ),
    };
  });

  return <DealSection id="services" title={t("title")} cards={cards} columns={3} aspect={1.18} length={2.6} />;
}
