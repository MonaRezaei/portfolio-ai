import { useTranslations } from "next-intl";
import { site } from "@/lib/site";
import { HeroBackground } from "../hero-background";
import { ChatDemo } from "../chat-demo";
import { TelegramIcon } from "../icons";

export function Hero() {
  const t = useTranslations("hero");
  // Free consultation starts with mini, the assistant bot, when it's set up; otherwise Mona's own Telegram.
  const consultHref = site.bot
    ? `https://t.me/${site.bot}?start=consult`
    : site.telegram
      ? `https://t.me/${site.telegram}`
      : "#order";
  const consultExternal = consultHref !== "#order";

  return (
    <HeroBackground>
      <section
        id="top"
        className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-12 text-ink sm:px-6 md:grid-cols-[1.15fr_1fr] md:pb-28 md:pt-20"
      >
        <div>
          <h1 className="text-[clamp(3rem,9vw,6.25rem)] leading-[1.05]">{t("title")}</h1>
          <p className="mt-6 max-w-[52ch] text-lg text-ink-soft">{t("body")}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a
              href="#order"
              className="lift rounded-full bg-action px-7 py-3.5 text-lg font-semibold text-white shadow-lg shadow-action/25 hover:bg-action-strong"
            >
              {t("ctaOrder")}
            </a>
            <a
              href={consultHref}
              target={consultExternal ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="lift flex items-center gap-2 rounded-full border-2 border-ink px-6 py-3 text-lg font-semibold hover:bg-ink hover:text-surface"
            >
              <TelegramIcon className="size-5" />
              {t("ctaConsult")}
            </a>
          </div>
        </div>

        <div className="flex justify-center md:justify-end">
          <div className="w-full max-w-md">
            <ChatDemo />
          </div>
        </div>
      </section>
    </HeroBackground>
  );
}
