import { useLocale, useTranslations } from "next-intl";
import type { DealCard } from "@/components/ui/card-deal";
import { DealSection } from "../deal-section";

type Item = { q: string; a: string };

export function Faq() {
  const t = useTranslations("faq");
  const locale = useLocale();
  const items = t.raw("items") as Item[];
  const num = new Intl.NumberFormat(locale);

  // Each question and its answer is one dealt card (always open, no accordion).
  const cards: DealCard[] = items.map((item, i) => ({
    label: `${item.q} ${item.a}`,
    content: (
      <div
        className="h-full w-full [container-type:size]"
        style={{ background: "var(--deal-bg, var(--color-surface))", color: "var(--deal-ink, var(--color-ink))" }}
      >
        <div className="flex h-full flex-col p-[6.5cqw]">
          <span
            className="grid size-[11cqw] place-items-center rounded-full font-display text-[5.5cqw]"
            style={{
              background: "color-mix(in oklab, var(--deal-ink, var(--color-brand)) 14%, transparent)",
              color: "var(--deal-ink, var(--color-brand))",
            }}
          >
            {num.format(i + 1)}
          </span>
          <h3 className="mt-[4cqw] font-sans text-[5.6cqw] font-bold leading-snug">{item.q}</h3>
          <p
            className="mt-[3cqw] text-[4.2cqw] leading-relaxed"
            style={{ color: "var(--deal-mute, var(--color-ink-soft))" }}
          >
            {item.a}
          </p>
        </div>
      </div>
    ),
  }));

  return <DealSection id="faq" title={t("title")} cards={cards} columns={3} aspect={0.68} length={3} />;
}
