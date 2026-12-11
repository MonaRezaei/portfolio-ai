import { useTranslations } from "next-intl";
import { skillYears } from "@/data/skills";
import { SkillBars, SkillSphere } from "../skills-visuals";

export function Skills() {
  const t = useTranslations("skills");

  return (
    <section id="skills" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <h2 className="text-5xl sm:text-6xl">{t("title")}</h2>
      <p className="mt-3 max-w-[60ch] text-ink-soft">{t("body")}</p>
      <div className="mt-12 grid items-center gap-12 md:grid-cols-2">
        <SkillSphere hint={t("hint")} />
        <SkillBars labels={skillYears.map((s) => t("years", { years: s.years }))} />
      </div>
    </section>
  );
}
