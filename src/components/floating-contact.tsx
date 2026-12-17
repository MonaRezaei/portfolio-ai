"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { site, telegramConsultUrl } from "@/lib/site";
import { ChatIcon, CloseIcon, TelegramIcon, WhatsAppIcon } from "./icons";

export function FloatingContact() {
  const t = useTranslations("contact");
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  const links = [
    telegramConsultUrl && { href: telegramConsultUrl, label: t("telegram"), Icon: TelegramIcon, bg: "bg-brand" },
    site.whatsapp && { href: `https://wa.me/${site.whatsapp}`, label: t("whatsapp"), Icon: WhatsAppIcon, bg: "bg-brand-strong" },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof ChatIcon; bg: string }[];

  if (links.length === 0) return null;

  return (
    <div className="fixed bottom-5 end-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.ul
            id="floating-links"
            className="flex flex-col items-end gap-2"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
          >
            {links.map(({ href, label, Icon, bg }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`lift flex items-center gap-2 rounded-full ${bg} px-4 py-2.5 font-medium text-white shadow-lg shadow-night/20`}
                >
                  <Icon className="size-5" />
                  {label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="floating-links"
        aria-label={t("floating")}
        className="lift grid size-14 place-items-center rounded-full bg-action text-white shadow-lg shadow-action/30"
      >
        {open ? <CloseIcon /> : <ChatIcon />}
      </button>
    </div>
  );
}
