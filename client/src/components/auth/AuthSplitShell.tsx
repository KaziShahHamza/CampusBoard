/**
 * Shared Split-Screen Auth Shell matching Figma Login & Register Designs.
 *
 * Renders the CampusBoard blue brand panel (desktop left / mobile top banner),
 * feature highlights, and elevated white form card container.
 */

import type { ReactNode } from "react";
import { Calendar, MessageSquare, MessagesSquare } from "lucide-react";
import { BrandLogo } from "@/components/shell/BrandLogo";
import { ThemeToggle } from "@/components/shell/ThemeToggle";

// Props configuring the hero copy and card content inside the auth split shell
interface AuthSplitShellProps {
  heroTitle: string;
  heroSubtitle: string;
  showMobileFeatures?: boolean;
  children: ReactNode;
}

// Feature highlights displayed on the CampusBoard auth branding panel
const AUTH_FEATURES = [
  {
    icon: MessageSquare,
    title: "Campus Discussions & Complaints",
    description: "Post text updates, voice concerns, and track solved issues.",
  },
  {
    icon: Calendar,
    title: "Upcoming Events",
    description: "Discover hackathons, club seminars, and department notices.",
  },
  {
    icon: MessagesSquare,
    title: "Real-Time Student Chat",
    description: "Message peers instantly for lab groups and study sessions.",
  },
] as const;

// Responsive split-screen layout for /login and /register pages
export function AuthSplitShell({
  heroTitle,
  heroSubtitle,
  showMobileFeatures = false,
  children,
}: AuthSplitShellProps) {
  return (
    <div className="min-h-screen bg-[#F3F4F6] transition-colors duration-200 lg:grid lg:grid-cols-[45%_55%] dark:bg-slate-950">
      {/* Desktop left brand column / mobile top hero banner */}
      <aside className="relative overflow-hidden bg-gradient-to-br from-[#2563EB] via-[#2563EB] to-[#4338CA] px-6 pb-16 pt-8 text-white lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:px-14 lg:py-12 dark:from-[#1E40AF] dark:via-[#1D4ED8] dark:to-[#312E81]">
        {/* Decorative subtle translucent rings matching Figma background */}
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-white/5"
          aria-hidden="true"
        />

        {/* Brand logo and hero headline */}
        <div className="relative z-10">
          <BrandLogo variant="inverted" size="lg" />

          <h1 className="mt-6 text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:mt-24 lg:text-4xl">
            {heroTitle}
          </h1>
          <p className="mt-3 hidden max-w-md text-sm leading-relaxed text-blue-100 lg:block">
            {heroSubtitle}
          </p>

          {/* Desktop feature list */}
          <ul className="mt-10 hidden space-y-5 lg:block">
            {AUTH_FEATURES.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-blue-100">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Desktop footer copyright */}
        <p className="relative z-10 hidden text-xs text-blue-200 lg:block">
          © 2026 CampusBoard · Verified University Network
        </p>
      </aside>

      {/* Form card panel */}
      <main className="relative z-20 -mt-10 flex flex-col items-center justify-center overflow-hidden px-4 pb-10 lg:mt-0 lg:px-12 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/4 hidden h-72 w-72 rounded-full bg-blue-400/15 blur-3xl lg:block dark:bg-blue-600/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 bottom-1/4 hidden h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl lg:block dark:bg-indigo-600/15"
        />
        <div className="relative mb-4 flex w-full max-w-[440px] justify-end lg:absolute lg:right-6 lg:top-6 lg:mb-0 lg:w-auto">
          <ThemeToggle variant="floating" />
        </div>
        <div className="relative w-full max-w-[440px] rounded-2xl border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-md sm:p-8 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-black/40">
          {children}
        </div>

        {/* Optional compact feature summary on mobile login */}
        {showMobileFeatures && (
          <ul className="mt-6 w-full max-w-[440px] space-y-3 px-2 lg:hidden">
            {AUTH_FEATURES.map(({ icon: Icon, title }) => (
              <li key={title} className="flex items-center gap-3 text-sm text-[#4B5563]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>{title}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Mobile footer copyright */}
        <p className="mt-6 text-center text-xs text-[#6B7280] lg:hidden">
          © 2026 CampusBoard · Verified University Network
        </p>
      </main>
    </div>
  );
}
