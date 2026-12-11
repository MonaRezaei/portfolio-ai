"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import Velaris from "@/components/ui/velaris";

// Animated hero background in the site palette, one set per color theme.
// Defined at module level so the arrays keep their identity between renders
// (Velaris rebuilds its WebGL program when they change).
//
// glow/glowStrength match the page-wide mouse light (.cursor-glow in
// globals.css: --color-support at 55% light / 26% dark), so the light looks the
// same when the pointer crosses from the hero into the rest of the page.
const LIGHT = {
  bg: "#f6f7f6", // --color-canvas (light)
  colors: ["#c8f3e8", "#9ef2e5", "#86d3bb", "#f6f7f6"],
  glow: "#9ef2e5", // --color-support
  glowStrength: 0.55,
  variant: "light" as const,
};
const DARK = {
  bg: "#0f1211", // --color-canvas (dark)
  colors: ["#5ec9b0", "#10b981", "#047857", "#0f1211"],
  glow: "#9ef2e5", // --color-support
  glowStrength: 0.3,
  variant: "dark" as const,
};

const noopSubscribe = () => () => {};

/**
 * Light theme: a pale mint gradient on the page background that fades into the
 * rest of the site. Dark theme: the deep green gradient. Until the theme is
 * known after hydration, only the container color (the theme's canvas color,
 * via CSS variable) shows, so there is no dark flash in light mode.
 */
export function HeroBackground({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const p = resolvedTheme === "dark" ? DARK : LIGHT;

  return (
    <Velaris
      bg={p.bg}
      colors={p.colors}
      glowColor={p.glow}
      glowStrength={p.glowStrength}
      variant={p.variant}
      containerBg="var(--color-canvas)"
      enabled={mounted && Boolean(resolvedTheme)}
      // fade into the next section instead of ending in a hard line
      fadeBottom="12rem"
      // soften the gradient toward the page color so the text stays readable in both themes
      tint="color-mix(in oklab, var(--color-canvas) 35%, transparent)"
      speed={1.2}
      grain={p.variant === "light" ? 0.15 : 0.3}
      height="auto"
    >
      {children}
    </Velaris>
  );
}
