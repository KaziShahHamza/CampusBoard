/**
 * Component Tests for ThemeProvider, ThemeToggle, and BrandLogo.
 *
 * Verifies Light / Dark / System theme cycling, localStorage persistence,
 * documentElement ".dark" class synchronization, and BrandLogo rendering.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_STORAGE_KEY, ThemeProvider } from "@/components/providers/ThemeProvider";
import { BrandLogo } from "@/components/shell/BrandLogo";
import { ThemeToggle } from "@/components/shell/ThemeToggle";

// Mock window.matchMedia for deterministic system preference tests in jsdom
function mockMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: prefersDark && query.includes("dark"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("ThemeProvider, ThemeToggle & BrandLogo", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    mockMatchMedia(false);
  });

  // Verify ThemeToggle cycles System -> Light -> Dark -> System and persists to localStorage
  it("cycles theme modes, updates <html>.dark class, and persists preference", async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeToggle variant="floating" />
      </ThemeProvider>
    );

    const button = screen.getByRole("button", { name: /switch theme/i });
    expect(button).toHaveTextContent("System");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    // System -> Light
    await user.click(button);
    expect(button).toHaveTextContent("Light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    // Light -> Dark
    await user.click(button);
    expect(button).toHaveTextContent("Dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    // Dark -> System (with light OS preference)
    await user.click(button);
    expect(button).toHaveTextContent("System");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  // Verify saved dark preference in localStorage hydrates immediately on mount
  it("restores saved dark mode preference from localStorage on mount", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");

    render(
      <ThemeProvider>
        <ThemeToggle variant="navbar" />
      </ThemeProvider>
    );

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByRole("button", { name: /current: dark/i })).toBeInTheDocument();
  });

  // Verify BrandLogo renders wordmark by default and omits it when showText is false
  it("renders BrandLogo SVG mark with optional wordmark", () => {
    const { rerender } = render(<BrandLogo />);
    expect(screen.getByText("CampusBoard")).toBeInTheDocument();

    rerender(<BrandLogo showText={false} variant="inverted" size="lg" />);
    expect(screen.queryByText("CampusBoard")).not.toBeInTheDocument();
  });
});
