import Image from "next/image";
import { useTranslations } from "next-intl";
import { BrainCircuitIcon, Gamepad2Icon, ImagesIcon, ListChecksIcon, PaletteIcon, ShoppingBagIcon } from "lucide-react";
import { BentoCard, BentoGrid } from "@/components/ui/bento-grid";
import { projects } from "@/data/projects";
import { site } from "@/lib/site";
import { GitHubIcon } from "../icons";

const icons = {
  gallery: ImagesIcon,
  quiz: ListChecksIcon,
  sneakers: ShoppingBagIcon,
  tictactoe: BrainCircuitIcon,
  color: PaletteIcon,
  snake: Gamepad2Icon,
} as const;

function ProjectImage({ id }: { id: string }) {
  return (
    <>
      <Image
        src={`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`}
        alt=""
        fill
        sizes="(min-width: 1024px) 33vw, 100vw"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {/* fade the photo into the card so the text stays readable */}
      <div className="absolute inset-0 bg-linear-to-t from-paper from-35% via-paper/80 to-paper/0" />
    </>
  );
}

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

      <BentoGrid className="mt-12 auto-rows-[18rem] lg:auto-rows-[19rem] lg:grid-rows-3">
        {projects.map((p) => {
          const title = t(`projects.${p.id}.title`);
          return (
            <BentoCard
              key={p.id}
              name={title}
              description={t(`projects.${p.id}.body`)}
              Icon={icons[p.id]}
              href={`${site.github}/${p.repo}`}
              cta={t("code")}
              ctaLabel={t("view", { name: title })}
              external
              background={<ProjectImage id={p.image} />}
              className={`rounded-[2rem] ${p.bento}`}
            />
          );
        })}
      </BentoGrid>
    </section>
  );
}
