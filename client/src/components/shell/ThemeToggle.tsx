/**
 * Theme Toggle Button Component (Light / Dark / System) for CampusBoard.
 *
 * Renders an accessible Sun / Moon / Monitor toggle button in TopNavbar and
 * Auth pages with smooth icon transitions and clear state tooltips.
 */

"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/providers/ThemeProvider";

// Props configuring ThemeToggle visual placement
interface ThemeToggleProps {
  variant?: "navbar" | "floating";
}

// Human-readable label for each ThemeMode
const THEME_LABELS: Record<ThemeMode, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

// Accessible icon button cycling between Light, Dark, and System themes
export function ThemeToggle({ variant = "navbar" }: ThemeToggleProps) {
  const { theme, resolvedTheme, cycleTheme } = useTheme();
  const label = THEME_LABELS[theme];

  const Icon = theme === "system" ? Monitor : resolvedTheme === "dark" ? Moon : Sun;

  const baseClass =
    variant === "floating"
      ? "inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white/90 px-3 text-xs font-medium text-[#111827] shadow-xs backdrop-blur-xs transition-all duration-200 hover:bg-white active:scale-95 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800"
      : "inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#4B5563] transition-all duration-200 hover:bg-gray-50 hover:text-[#111827] active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white";

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={`Theme: ${label} (click to switch)`}
      aria-label={`Switch theme (current: ${label})`}
      className={baseClass}
    >
      <Icon className="h-4 w-4 transition-transform duration-200" aria-hidden="true" />
      {variant === "floating" && <span>{label}</span>}
    </button>
  );
}
