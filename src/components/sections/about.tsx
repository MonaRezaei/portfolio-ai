import { useTranslations } from "next-intl";
import { skills } from "@/data/projects";

export function About() {
  const t = useTranslations("about");

  return (
    <section id="about" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-12 rounded-[2.5rem] bg-surface p-8 sm:p-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 className="text-5xl sm:text-6xl">{t("title")}</h2>
          {(t.raw("body") as string[]).map((p) => (
            <p key={p} className="mt-5 max-w-[60ch] text-lg text-ink-soft">
              {p}
            </p>
          ))}
        </div>
        <div>
          <h3 className="text-2xl">{t("skillsTitle")}</h3>
          <ul className="mt-5 flex flex-wrap gap-2" dir="ltr">
            {skills.map((s) => (
              <li key={s} className="rounded-full border-2 border-ink/10 px-4 py-1.5">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
