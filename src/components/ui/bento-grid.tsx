import type { ComponentType, ReactNode } from "react";
import { ArrowRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const BentoGrid = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "grid w-full auto-rows-[22rem] grid-cols-3 gap-4",
        className,
      )}
    >
      {children}
    </div>
  );
};

/*
 * Hover behaviour: on mouse/trackpad devices (`can-hover`) the CTA is hidden
 * and slides in on hover or keyboard focus. Touch devices have no hover, so
 * they get the "hovered" layout permanently and the link stays reachable.
 */
const BentoCard = ({
  name,
  className,
  background,
  Icon,
  description,
  href,
  cta,
  ctaLabel,
  external = false,
}: {
  name: string;
  className: string;
  background: ReactNode;
  Icon: ComponentType<{ className?: string }>;
  description: string;
  href: string;
  cta: string;
  /** Accessible name for the CTA link when `cta` alone is ambiguous (e.g. "View code for X"). */
  ctaLabel?: string;
  /** Open the CTA link in a new tab. */
  external?: boolean;
}) => (
  <div
    key={name}
    className={cn(
      "group relative col-span-3 flex flex-col justify-between overflow-hidden rounded-xl",
      // light styles
      "bg-surface [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]",
      // dark styles
      "transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset]",
      className,
    )}
  >
    <div>{background}</div>
    {/*
      Makes the whole card clickable. Hidden from assistive tech and the tab
      order: the CTA link below is the accessible version of the same link.
    */}
    <a
      href={href}
      tabIndex={-1}
      aria-hidden="true"
      className="absolute inset-0 z-[5]"
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    />
    <div className="pointer-events-none z-10 flex -translate-y-10 transform-gpu flex-col gap-1 p-6 transition-all duration-300 can-hover:translate-y-0 can-hover:group-hover:-translate-y-10 can-hover:group-focus-within:-translate-y-10">
      <Icon className="h-12 w-12 origin-left scale-75 rtl:origin-right transform-gpu text-ink transition-all duration-300 ease-in-out can-hover:scale-100 can-hover:group-hover:scale-75 can-hover:group-focus-within:scale-75" />
      <h3 className="text-xl font-semibold text-ink">
        {name}
      </h3>
      <p className="max-w-lg text-ink-soft">{description}</p>
    </div>

    <div
      className={cn(
        "pointer-events-none absolute bottom-0 z-10 flex w-full transform-gpu flex-row items-center p-4 transition-all duration-300",
        "can-hover:translate-y-10 can-hover:opacity-0 can-hover:group-hover:translate-y-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:translate-y-0 can-hover:group-focus-within:opacity-100",
      )}
    >
      <Button variant="ghost" asChild size="sm" className="lift pointer-events-auto rounded-full">
        <a
          href={href}
          aria-label={ctaLabel}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {cta}
          <ArrowRightIcon className="ms-2 h-4 w-4 rtl:rotate-180" />
        </a>
      </Button>
    </div>
    <div className="pointer-events-none absolute inset-0 transform-gpu transition-all duration-300 group-hover:bg-ink/[.03]" />
  </div>
);

export { BentoCard, BentoGrid };
