"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";

type Message = { from: "client" | "me"; text: string };
type Conversation = { topic: string; messages: Message[] };

// Timing in ms
const START_DELAY = 600;
const TYPING_TIME = 1300; // typing indicator before each of Mona's replies
const READ_TIME = 1100; // pause after each message
const RESTART_AFTER = 4500; // pause after the last message before replaying

/**
 * A chat that plays out message by message while it is on screen, like a real
 * conversation: new messages arrive at the bottom and push older ones up,
 * Mona "types" before each reply, and after a pause the next sample
 * conversation starts. The chips under the chat jump to a conversation.
 */
export function ChatDemo() {
  const t = useTranslations("chat");
  const locale = useLocale();
  const conversations = t.raw("conversations") as Conversation[];
  const reduce = useReducedMotion();

  const boxRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { amount: 0.4 });

  const [conv, setConv] = useState(0);
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  // bumped on every (re)start so the effect below replays from an empty chat
  const [round, setRound] = useState(0);
  const messages = conversations[conv].messages;

  function playConversation(i: number) {
    setConv(i);
    setRound((r) => r + 1);
  }

  useEffect(() => {
    if (reduce || !inView) return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    // start each round from an empty chat
    at(0, () => {
      setShown(0);
      setTyping(false);
    });

    let time = START_DELAY;
    messages.forEach((m, i) => {
      if (m.from === "me") {
        at(time, () => setTyping(true));
        time += TYPING_TIME;
      }
      at(time, () => {
        setTyping(false);
        setShown(i + 1);
      });
      time += READ_TIME;
    });

    at(time + RESTART_AFTER, () => playConversation((conv + 1) % conversations.length));

    return () => timers.forEach(clearTimeout);
  }, [reduce, inView, round]); // eslint-disable-line react-hooks/exhaustive-deps

  // With reduced motion the whole conversation is shown at once, without animation.
  const visible = reduce ? messages : messages.slice(0, shown);

  return (
    <figure
      aria-label={t("label")}
      className="relative w-full max-w-md overflow-hidden rounded-[2rem] bg-surface shadow-2xl shadow-brand/25 ring-1 ring-ink/5"
    >
      <figcaption className="flex items-center gap-3 border-b border-ink/10 px-5 py-4">
        {/* Mona's photo (public/mona-avatar.jpg: a 192px head-and-shoulders crop of the original portrait).
            Decorative: her name is right next to it. When replacing the photo, use a new file name:
            browsers cache optimized images for hours by URL. */}
        <Image
          src="/mona-avatar.jpg"
          alt=""
          width={44}
          height={44}
          className="size-11 shrink-0 rounded-full object-cover"
        />
        <span className="flex flex-col leading-tight">
          <span className="font-semibold">{t("name")}</span>
          <span className="text-xs text-ink-soft">{t(typing ? "typing" : "status")}{typing && "…"}</span>
        </span>
      </figcaption>

      {/* full conversation for screen readers; the animated version below is decorative */}
      <ol className="sr-only">
        {messages.map((m, i) => (
          <li key={i}>{m.text}</li>
        ))}
      </ol>

      <div
        ref={boxRef}
        aria-hidden="true"
        data-chat-box
        className="flex h-[22rem] flex-col justify-end gap-2.5 overflow-hidden bg-[radial-gradient(circle_at_1px_1px,var(--color-canvas-deep)_1px,transparent_0)] bg-[size:18px_18px] px-4 py-5 [mask-image:linear-gradient(to_bottom,transparent,black_2.5rem)]"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((m, i) => {
            const mine = m.from === "client";
            // bubbles grow out of their tail corner; in RTL the sides swap
            const onRight = mine !== (locale === "fa");
            return (
              <motion.p
                key={`${round}-${i}`}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 16, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.25 } }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                style={{ transformOrigin: onRight ? "bottom right" : "bottom left" }}
                className={`max-w-[85%] rounded-3xl px-4 py-2.5 text-[0.95rem] leading-relaxed ${
                  mine
                    ? "self-end rounded-ee-md bg-highlight text-night"
                    : "self-start rounded-es-md bg-brand text-white"
                }`}
              >
                {m.text}
              </motion.p>
            );
          })}

          {typing && (
            <motion.span
              key={`typing-${round}-${shown}`}
              layout
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="flex h-10 items-center gap-1 self-start rounded-3xl rounded-es-md bg-canvas-deep px-4"
            >
              <span className="typing-dot size-1.5 rounded-full bg-brand" />
              <span className="typing-dot size-1.5 rounded-full bg-brand" />
              <span className="typing-dot size-1.5 rounded-full bg-brand" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div role="group" aria-label={t("pick")} className="flex gap-2 overflow-x-auto border-t border-ink/10 px-4 py-3">
        {conversations.map((c, i) => (
          <button
            key={c.topic}
            type="button"
            aria-pressed={i === conv}
            onClick={() => playConversation(i)}
            className="lift shrink-0 rounded-full bg-canvas px-3.5 py-1.5 text-sm hover:bg-canvas-deep aria-pressed:bg-brand aria-pressed:text-white"
          >
            {c.topic}
          </button>
        ))}
      </div>
    </figure>
  );
}
