/**
 * Facebook Group Header Banner and Navigation Tabs for CampusBoard.
 *
 * Displays the single campus-wide community title and the 4 scoped navigation
 * tabs: Discussion, Complain Board, Upcoming Events, and Live Chat.
 */

"use client";

import { Globe } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Props accepted by the GroupHeaderTabs banner
interface GroupHeaderTabsProps {
  openComplaintsCount?: number;
}

// Scoped CampusBoard group navigation tabs (no Request Board, no Members tab)
const GROUP_TABS = [
  { href: "/", label: "Discussion" },
  { href: "/complaints", label: "Complain Board" },
  { href: "/events", label: "Upcoming Events" },
  { href: "/chat", label: "Live Chat", showLiveDot: true },
] as const;

// Group title card and horizontal tab bar matching Figma 04-feed-desktop
export function GroupHeaderTabs({ openComplaintsCount }: GroupHeaderTabsProps) {
  const pathname = usePathname();

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Elevated gradient cover banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#4F46E5] px-5 py-5 text-white sm:px-6 sm:py-6 dark:from-[#1D4ED8] dark:via-[#2563EB] dark:to-[#3730A3]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 left-1/3 h-36 w-56 rounded-full bg-indigo-300/15 blur-2xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              CampusBoard · University Community
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-blue-100">
              <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Public Campus Group · Verified Students &amp; Administration</span>
            </p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" aria-hidden="true" />
            Live Campus Hub
          </span>
        </div>
      </div>

      {/* Horizontal navigation tabs */}
      <nav aria-label="Group sections" className="flex items-center gap-1 overflow-x-auto px-3 sm:px-5">
        {GROUP_TABS.map((tab) => {
          const isActive =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "border-[#2563EB] text-[#2563EB] dark:border-blue-400 dark:text-blue-400"
                  : "border-transparent text-[#4B5563] hover:border-gray-300 hover:text-[#111827] dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-100"
              }`}
            >
              <span>{tab.label}</span>
              {tab.href === "/complaints" &&
                typeof openComplaintsCount === "number" &&
                openComplaintsCount > 0 && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-[#DC2626] dark:bg-red-950/70 dark:text-red-300">
                    {openComplaintsCount}
                  </span>
                )}
              {"showLiveDot" in tab && tab.showLiveDot && (
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#16A34A]" aria-hidden="true" />
              )}
            </Link>
          );
        })}
      </nav>
    </section>
  );
}
