"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      aria-label="Toggle theme"
      className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-secondary"
    >
      <Sun className="h-4 w-4 hidden dark:block text-primary" />
      <Moon className="h-4 w-4 block dark:hidden" />
    </button>
  );
}