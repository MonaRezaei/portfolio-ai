import { useTranslations } from "next-intl";
import { site } from "@/lib/site";
import { ChatDemo } from "../chat-demo";
import { TelegramIcon } from "../icons";

export function Hero() {
  const t = useTranslations("hero");
  const consultHref = site.telegram ? `https://t.me/${site.telegram}` : "#order";

  return (
    <section id="top" className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-12 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pb-28 md:pt-20">
      <div>
        <h1 className="text-[clamp(3rem,9vw,6.25rem)] leading-[1.05] text-ink">{t("title")}</h1>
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
            target={site.telegram ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="lift flex items-center gap-2 rounded-full border-2 border-ink px-6 py-3 text-lg font-semibold hover:bg-ink hover:text-surface"
          >
            <TelegramIcon className="size-5" />
            {t("ctaConsult")}
          </a>
        </div>
      </div>

      <div className="relative flex justify-center md:justify-end">
        {/* colored shapes behind the chat window */}
        <div aria-hidden="true" className="absolute -top-6 end-2 size-40 rounded-full bg-support sm:size-52" />
        <div
          aria-hidden="true"
          className="absolute -bottom-8 start-0 h-48 w-56 -rotate-12 rounded-[3rem] bg-highlight sm:start-6"
        />
        <div className="relative w-full max-w-md">
          <ChatDemo />
        </div>
      </div>
    </section>
  );
}
