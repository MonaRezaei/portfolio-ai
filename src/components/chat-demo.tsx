"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";

type Message = { from: "client" | "me"; text: string };

// One orchestrated moment: the conversation plays out once when the page loads.
export function ChatDemo() {
  const t = useTranslations("chat");
  const locale = useLocale();
  const messages = t.raw("messages") as Message[];
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);

  // With reduced motion, the whole conversation is shown at once.
  const visibleCount = reduce ? messages.length : shown;

  useEffect(() => {
    if (reduce) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 500;
    messages.forEach((m, i) => {
      if (m.from === "me") {
        timers.push(setTimeout(() => setTyping(true), at));
        at += 1000;
      }
      timers.push(
        setTimeout(() => {
          setTyping(false);
          setShown(i + 1);
        }, at),
      );
      at += 900;
    });
    return () => timers.forEach(clearTimeout);
  }, [reduce, messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <figure
      aria-label={t("label")}
      className="relative w-full max-w-md overflow-hidden rounded-[2rem] bg-paper shadow-2xl shadow-violet/25 ring-1 ring-ink/5"
    >
      <figcaption className="flex items-center gap-3 border-b border-ink/10 px-5 py-4">
        <span
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-full bg-violet font-display text-xl text-white"
        >
          {locale === "fa" ? "م" : "M"}
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-semibold">{t("name")}</span>
          <span className="text-xs text-ink-soft">{t("status")}</span>
        </span>
      </figcaption>

      <div className="flex flex-col gap-2.5 bg-[radial-gradient(circle_at_1px_1px,var(--color-lilac-deep)_1px,transparent_0)] bg-[size:18px_18px] px-4 py-5">
        {messages.map((m, i) => {
          const visible = i < visibleCount;
          const mine = m.from === "client";
          const typingHere = typing && i === visibleCount;
          return (
            <div key={i} className={`relative flex flex-col ${mine ? "items-end" : "items-start"}`}>
              {typingHere && (
                <span
                  aria-hidden="true"
                  className="absolute start-0 top-0 flex h-10 items-center gap-1 rounded-3xl rounded-es-md bg-lilac px-4"
                >
                  <span className="typing-dot size-1.5 rounded-full bg-violet" />
                  <span className="typing-dot size-1.5 rounded-full bg-violet" />
                  <span className="typing-dot size-1.5 rounded-full bg-violet" />
                </span>
              )}
            <motion.p
              aria-hidden={!visible}
              initial={false}
              animate={visible ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className={`max-w-[85%] rounded-3xl px-4 py-2.5 text-[0.95rem] leading-relaxed ${
                mine ? "rounded-ee-md bg-saffron text-night" : "rounded-es-md bg-violet text-white"
              }`}
            >
              {m.text}
            </motion.p>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
