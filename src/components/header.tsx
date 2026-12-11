"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CloseIcon, MenuIcon } from "./icons";
import { ThemeSwitcher } from "./ui/theme-switcher-1";

const sections = ["services", "work", "process", "about", "skills", "faq"] as const;

export function Header() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const other = locale === "fa" ? "en" : "fa";
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:gap-6">
        <a
          href="#top"
          aria-label={t("home")}
          onClick={(e) => {
            // scroll to the very top (the hero sits under the sticky header) and drop the #top hash
            e.preventDefault();
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
            history.replaceState(null, "", window.location.pathname);
            setOpen(false);
          }}
          className="lift shrink-0 rounded-lg"
        >
          {/* Same English logo in both languages. The PNG is white-only, so it is used as a
              mask and filled with the text color: dark in light mode, light in dark mode. */}
          <span
            aria-hidden="true"
            className="block h-8 w-[100px] bg-ink sm:h-9 sm:w-[115px] [mask:url(/logo.png)_center/contain_no-repeat] [-webkit-mask:url(/logo.png)_center/contain_no-repeat]"
          />
        </a>

        <nav aria-label={t("menu")} className="ms-auto hidden lg:block">
          <ul className="flex items-center gap-6 text-[0.95rem]">
            {sections.map((s) => (
              <li key={s}>
                <a href={`#${s}`} className="text-ink-soft hover:text-ink">
                  {t(s)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <ThemeSwitcher
            labels={{
              group: t("theme.group"),
              system: t("theme.system"),
              light: t("theme.light"),
              dark: t("theme.dark"),
            }}
          />
          <Link
            href="/"
            locale={other}
            lang={other}
            aria-label={t("switchLabel")}
            className="lift rounded-full px-2 py-1.5 text-sm font-medium hover:bg-canvas-deep sm:px-3"
          >
            {t("switchTo")}
          </Link>
        </div>

        <a
          href="#order"
          className="lift hidden rounded-full bg-ink px-5 py-2 text-sm font-medium text-surface hover:bg-brand hover:text-white sm:inline-block"
        >
          {t("order")}
        </a>

        <button
          type="button"
          className="lift -me-2 shrink-0 rounded-full p-2 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? t("close") : t("menu")}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label={t("menu")} className="border-t border-ink/10 lg:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col px-4 py-3">
            {[...sections, "order" as const].map((s) => (
              <li key={s}>
                <a
                  href={`#${s}`}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2 py-3 text-lg hover:bg-canvas-deep"
                >
                  {t(s)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
