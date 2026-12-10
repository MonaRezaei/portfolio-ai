import { useTranslations } from "next-intl";
import { PlusIcon } from "../icons";

type Item = { q: string; a: string };

export function Faq() {
  const t = useTranslations("faq");
  const items = t.raw("items") as Item[];

  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <h2 className="text-5xl sm:text-6xl">{t("title")}</h2>
      <div className="mt-10 flex flex-col gap-3">
        {items.map((item) => (
          <details key={item.q} className="group rounded-3xl bg-surface px-6 open:bg-canvas-deep">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {item.q}
              <PlusIcon className="size-5 shrink-0 transition-transform group-open:rotate-45" />
            </summary>
            <p className="max-w-[65ch] pb-6 text-ink-soft">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
