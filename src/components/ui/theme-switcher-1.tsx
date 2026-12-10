"use client";

import { MonitorIcon, MoonStarIcon, SunIcon } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import type { JSX } from "react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

type ThemeValue = "system" | "light" | "dark";

export type ThemeSwitcherLabels = { group: string } & Record<ThemeValue, string>;

const DEFAULT_LABELS: ThemeSwitcherLabels = {
  group: "Theme",
  system: "Switch to system theme",
  light: "Switch to light theme",
  dark: "Switch to dark theme",
};

function ThemeOption({
  icon,
  value,
  label,
  isActive,
  onClick,
}: {
  icon: JSX.Element;
  value: ThemeValue;
  label: string;
  isActive?: boolean;
  onClick: (value: ThemeValue) => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "relative flex size-8 cursor-default items-center justify-center rounded-full transition-all [&_svg]:size-4",
        isActive ? "text-ink" : "text-ink-soft/70 hover:text-ink",
      )}
      role="radio"
      aria-checked={isActive}
      aria-label={label}
      title={label}
      onClick={() => onClick(value)}
    >
      {icon}

      {isActive && (
        <motion.div
          layoutId="theme-option"
          transition={{ type: "spring", bounce: 0.3, duration: 0.6 }}
          className="absolute inset-0 rounded-full border border-ink/20"
        />
      )}
    </button>
  );
}

const THEME_OPTIONS: { icon: JSX.Element; value: ThemeValue }[] = [
  { icon: <MonitorIcon />, value: "system" },
  { icon: <SunIcon />, value: "light" },
  { icon: <MoonStarIcon />, value: "dark" },
];

// true only after hydration; the stored theme is unknown on the server
const noopSubscribe = () => () => {};
const useIsMounted = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

function ThemeSwitcher({ labels = DEFAULT_LABELS }: { labels?: ThemeSwitcherLabels }) {
  const { theme, setTheme } = useTheme();
  const isMounted = useIsMounted();

  if (!isMounted) {
    return <div className="flex h-8 w-24" />;
  }

  return (
    <motion.div
      key={String(isMounted)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="inline-flex items-center overflow-hidden rounded-full bg-surface ring-1 ring-ink/10 ring-inset"
      role="radiogroup"
      aria-label={labels.group}
    >
      {THEME_OPTIONS.map((option) => (
        <ThemeOption
          key={option.value}
          icon={option.icon}
          value={option.value}
          label={labels[option.value]}
          isActive={theme === option.value}
          onClick={setTheme}
        />
      ))}
    </motion.div>
  );
}

export { ThemeSwitcher };
