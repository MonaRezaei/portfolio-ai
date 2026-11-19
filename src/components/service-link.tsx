"use client";

import type { Service } from "@/lib/site";

export const SELECT_SERVICE_EVENT = "select-service";

// Jumps to the order form with this service already selected.
export function ServiceLink({
  service,
  className,
  children,
}: {
  service: Service;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href="#order"
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(SELECT_SERVICE_EVENT, { detail: service }))}
    >
      {children}
    </a>
  );
}
