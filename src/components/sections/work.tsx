import { useTranslations } from "next-intl";
import { projects } from "@/data/projects";
import { site } from "@/lib/site";
import { GitHubIcon } from "../icons";

const tones = {
  violet: "bg-violet text-white",
  pom: "bg-pom text-white",
  teal: "bg-teal text-night",
  saffron: "bg-saffron text-night",
} as const;

export function Work() {
  const t = useTranslations("work");

  return (
    <section id="work" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-5xl sm:text-6xl">{t("title")}</h2>
          <p className="mt-3 text-ink-soft">{t("body")}</p>
        </div>
        <a
          href={site.github}
          target="_blank"
          rel="noopener noreferrer"
          className="lift flex items-center gap-2 rounded-full border-2 border-ink px-5 py-2.5 font-semibold hover:bg-ink hover:text-paper"
        >
          <GitHubIcon className="size-5" />
          {t("all")}
        </a>
      </div>

      <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const title = t(`projects.${p.id}.title`);
          return (
            <li key={p.id}>
              <a
                href={`${site.github}/${p.repo}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("view", { name: title })}
                className="group flex h-full flex-col overflow-hidden rounded-[2rem] bg-paper ring-1 ring-ink/5"
              >
                <div className={`flex aspect-[16/10] items-end p-6 ${tones[p.tone]}`}>
                  <h3 className="text-4xl group-hover:underline group-hover:decoration-2 group-hover:underline-offset-8">
                    {title}
                  </h3>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-6">
                  <p className="text-ink-soft">{t(`projects.${p.id}.body`)}</p>
                  <ul className="mt-auto flex flex-wrap gap-2" dir="ltr">
                    {p.tech.map((tech) => (
                      <li key={tech} className="rounded-full bg-lilac px-3 py-1 text-sm">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
