import { useTranslations } from "next-intl";
import { LiquidMetalFrame } from "@/components/ui/liquid-metal-frame";

export function About() {
  const t = useTranslations("about");

  return (
    <section id="about" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      {/* the box styled like the liquid metal button: chrome ring, theme-aware inner surface */}
      <LiquidMetalFrame innerClassName="p-8 sm:p-12">
        <h2 className="text-5xl sm:text-6xl">{t("title")}</h2>
        {(t.raw("body") as string[]).map((p) => (
          <p key={p} className="mt-5 max-w-[65ch] text-lg text-ink-soft">
            {p}
          </p>
        ))}
      </LiquidMetalFrame>
    </section>
  );
}
