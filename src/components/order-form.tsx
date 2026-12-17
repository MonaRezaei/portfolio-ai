"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { submitOrder, type OrderField, type OrderState } from "@/app/actions/order";
import { services, site, type Service } from "@/lib/site";
import { CheckIcon, TelegramIcon } from "./icons";
import { SELECT_SERVICE_EVENT } from "./service-link";

const budgets = ["unsure", "low", "mid", "high"] as const;

const field =
  "w-full rounded-2xl border-2 border-transparent bg-white px-4 py-3 text-night placeholder:text-night/50 focus:border-highlight focus:outline-none aria-[invalid=true]:border-danger";

export function OrderForm() {
  const t = useTranslations("order");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<OrderState, FormData>(submitOrder, { status: "idle" });
  const [service, setService] = useState<Service>("website");
  const [dismissedId, setDismissedId] = useState<number>();
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  // "Order this" buttons in the services section preselect a service.
  useEffect(() => {
    const onSelect = (e: Event) => setService((e as CustomEvent<Service>).detail);
    // links anywhere on the page with data-select-service="<service>" (e.g. the dealt service cards)
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("[data-select-service]");
      const value = link?.getAttribute("data-select-service");
      if (value && (services as readonly string[]).includes(value)) setService(value as Service);
    };
    window.addEventListener(SELECT_SERVICE_EVENT, onSelect);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener(SELECT_SERVICE_EVENT, onSelect);
      document.removeEventListener("click", onClick);
    };
  }, []);

  // After a failed submit, move focus to the first field that needs fixing.
  useEffect(() => {
    if (state.status !== "error") return;
    const first = state.fieldErrors?.[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [state]);

  const showSuccess = state.status === "success" && state.id !== dismissedId;

  useEffect(() => {
    if (showSuccess) statusRef.current?.focus();
  }, [showSuccess]);

  if (showSuccess) {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="flex flex-col items-start gap-5 rounded-[2rem] bg-white p-8 text-night">
        <span className="grid size-14 place-items-center rounded-full bg-support">
          <CheckIcon className="size-7" />
        </span>
        <p className="text-lg">{t("success")}</p>
        <div className="flex flex-wrap gap-3">
          {/* mini, the assistant bot, picks up this order in Telegram */}
          {site.bot && state.startId && (
            <a
              href={`https://t.me/${site.bot}?start=o${state.startId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="lift flex items-center gap-2 rounded-full bg-night px-5 py-2.5 font-semibold text-white hover:bg-brand-strong"
            >
              <TelegramIcon className="size-5" />
              {t("continueWithMini")}
            </a>
          )}
          <button
            type="button"
            onClick={() => setDismissedId(state.id)}
            className="lift rounded-full border-2 border-night px-5 py-2.5 font-semibold hover:bg-night hover:text-white"
          >
            {t("sendAnother")}
          </button>
        </div>
      </div>
    );
  }

  const invalid = (f: OrderField) => state.status === "error" && !!state.fieldErrors?.includes(f);

  const errorText = (f: OrderField) =>
    invalid(f) ? (
      <p id={`${f}-error`} className="mt-2 text-sm font-medium text-danger-soft">
        {t(`errors.${f}`)}
      </p>
    ) : null;

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="flex flex-col gap-6"
    >
      <input type="hidden" name="locale" value={locale} />

      {/* honeypot, hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -start-[9999px] size-px overflow-hidden">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-2 block font-medium">
            {t("name")}
          </label>
          <input
            id="name"
            name="name"
            dir="auto"
            autoComplete="name"
            maxLength={80}
            aria-invalid={invalid("name")}
            aria-describedby={invalid("name") ? "name-error" : undefined}
            className={field}
          />
          {errorText("name")}
        </div>
        <div>
          <label htmlFor="contact" className="mb-2 block font-medium">
            {t("contact")}
          </label>
          <input
            id="contact"
            name="contact"
            dir="auto"
            maxLength={120}
            placeholder={t("contactHint")}
            aria-invalid={invalid("contact")}
            aria-describedby={invalid("contact") ? "contact-error" : undefined}
            className={field}
          />
          {errorText("contact")}
        </div>
      </div>

      <fieldset>
        <legend className="mb-3 font-medium">{t("service")}</legend>
        <div className="flex flex-wrap gap-2">
          {services.map((s) => (
            <label
              key={s}
              className="lift cursor-pointer rounded-full border-2 border-white/30 px-5 py-2.5 has-[:checked]:border-highlight has-[:checked]:bg-highlight has-[:checked]:text-night has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-highlight"
            >
              <input
                type="radio"
                name="service"
                value={s}
                checked={service === s}
                onChange={() => setService(s)}
                className="sr-only"
              />
              {t(`serviceOptions.${s}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="budget" className="mb-2 block font-medium">
          {t("budget")}
        </label>
        <select id="budget" name="budget" defaultValue="unsure" className={`${field} appearance-auto`}>
          {budgets.map((b) => (
            <option key={b} value={b}>
              {t(`budgetOptions.${b}`)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="message" className="mb-2 block font-medium">
          {t("message")}
        </label>
        <textarea
          id="message"
          name="message"
          dir="auto"
          rows={5}
          maxLength={3000}
          placeholder={t("messageHint")}
          aria-invalid={invalid("message")}
          aria-describedby={invalid("message") ? "message-error" : undefined}
          className={`${field} resize-y`}
        />
        {errorText("message")}
      </div>

      <div aria-live="polite">
        {state.status === "error" && state.error && (
          <p role="alert" className="rounded-2xl bg-danger px-4 py-3 font-medium text-white">
            {t(`errors.${state.error}`)}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="lift self-start rounded-full bg-action px-8 py-3.5 text-lg font-semibold text-white hover:bg-action-strong disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? `${t("sending")}…` : t("submit")}
      </button>
    </form>
  );
}
