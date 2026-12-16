/**
 * Class-Based Light / Dark / System Theme Provider for CampusBoard.
 *
 * Persists user preference in localStorage ("campusboard-theme"), listens to
 * OS prefers-color-scheme changes in system mode, and synchronizes the ".dark"
 * class on document.documentElement for zero-flash Tailwind dark styling.
 */

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

// Supported theme preference values persisted in localStorage
export type ThemeMode = "light" | "dark" | "system";

// Effective rendered color scheme applied to the document root
export type ResolvedTheme = "light" | "dark";

// LocalStorage key shared with the zero-flash inline script in layout.tsx
export const THEME_STORAGE_KEY = "campusboard-theme";

// Shape exposed by the ThemeContext hook
interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeMode) => void;
  cycleTheme: () => void;
}

// React context storing active theme preference and toggle callbacks
const ThemeContext = createContext<ThemeContextValue | null>(null);

// Read OS dark-mode preference safely (SSR & jsdom compatible)
function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// Apply or remove the .dark class and color-scheme on <html>
function applyDocumentTheme(resolved: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

// Parse a stored string into a valid ThemeMode with safe fallback to "system"
function parseStoredTheme(raw: string | null): ThemeMode {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "system";
}

// Props accepted by ThemeProvider
interface ThemeProviderProps {
  children: ReactNode;
}

// Provider synchronizing CampusBoard Light/Dark/System mode with DOM & localStorage
export function ThemeProvider({ children }: ThemeProviderProps) {
  // User-selected theme preference ("system" by default)
  const [theme, setThemeState] = useState<ThemeMode>("system");
  // Resolved active color scheme ("light" or "dark")
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  // Hydrate saved theme from localStorage on client mount
  useEffect(() => {
    const saved = parseStoredTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
    const resolved = saved === "system" ? getSystemTheme() : saved;
    setThemeState(saved);
    setResolvedTheme(resolved);
    applyDocumentTheme(resolved);
  }, []);

  // React to OS theme changes whenever user preference is "system"
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (theme === "system") {
        const nextResolved: ResolvedTheme = media.matches ? "dark" : "light";
        setResolvedTheme(nextResolved);
        applyDocumentTheme(nextResolved);
      }
    };
    media.addEventListener?.("change", handleChange);
    return () => media.removeEventListener?.("change", handleChange);
  }, [theme]);

  // Persist a new ThemeMode and immediately update <html> class
  const setTheme = useCallback((next: ThemeMode) => {
    const nextResolved = next === "system" ? getSystemTheme() : next;
    setThemeState(next);
    setResolvedTheme(nextResolved);
    applyDocumentTheme(nextResolved);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in private browsing modes
    }
  }, []);

  // Cycle cleanly across Light -> Dark -> System modes
  const cycleTheme = useCallback(() => {
    const order: ThemeMode[] = ["light", "dark", "system"];
    const nextIndex = (order.indexOf(theme) + 1) % order.length;
    setTheme(order[nextIndex]);
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme, cycleTheme }),
    [theme, resolvedTheme, setTheme, cycleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Hook to read or update the active CampusBoard theme
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "system",
      resolvedTheme: "light",
      setTheme: () => {},
      cycleTheme: () => {},
    };
  }
  return ctx;
}
