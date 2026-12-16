/**
 * Root Next.js App Router Layout for CampusBoard.
 *
 * Loads the Inter Google Font, configures SEO metadata, applies global
 * Tailwind styles, and mounts shared client providers.
 */

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

// Primary Inter font family matching the CampusBoard Figma Design System
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Application-wide page metadata
export const metadata: Metadata = {
  title: "CampusBoard — University Community",
  description:
    "Single campus-wide university community for discussions, anonymous complaints, upcoming events, and real-time student chat.",
};

// Props accepted by the root layout component
interface RootLayoutProps {
  children: ReactNode;
}

// Zero-flash inline script applying saved or system dark theme before first paint
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('campusboard-theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

// Root HTML layout shell shared across all CampusBoard routes
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script id="campusboard-theme-init">{THEME_INIT_SCRIPT}</script>
      </head>
      <body className="min-h-screen bg-[#F3F4F6] text-[#111827] font-sans antialiased transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
