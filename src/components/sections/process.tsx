import { useLocale, useTranslations } from "next-intl";

type Step = { title: string; body: string };

const dots = ["bg-brand text-white", "bg-support text-night", "bg-highlight text-night", "bg-ink text-surface"];

export function Process() {
  const t = useTranslations("process");
  const locale = useLocale();
  const steps = t.raw("steps") as Step[];
  const num = new Intl.NumberFormat(locale);

  return (
    <section id="process" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <h2 className="text-5xl sm:text-6xl">{t("title")}</h2>
      <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-8">
        {/* the path connecting the steps */}
        <span
          aria-hidden="true"
          className="absolute top-7 hidden border-t-[3px] border-dashed border-ink/20 md:block"
          // from the first circle's center to the last one's: 4 columns, 3 gaps of 2rem
          style={{ insetInlineStart: "1.75rem", insetInlineEnd: "calc((100% - 6rem) / 4 - 1.75rem)" }}
        />
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-5 md:flex-col md:gap-0">
            <span
              className={`grid size-14 shrink-0 place-items-center rounded-full font-display text-2xl ${dots[i % dots.length]}`}
            >
              {num.format(i + 1)}
            </span>
            <div>
              <h3 className="text-2xl md:mt-5">{s.title}</h3>
              <p className="mt-2 text-ink-soft">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
