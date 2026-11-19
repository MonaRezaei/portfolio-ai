"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

// Sets data-theme="light" | "dark" on <html> before paint (matches the `dark` variant in globals.css)
// and stores the visitor's choice ("system" | "light" | "dark") in localStorage under "theme".
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
