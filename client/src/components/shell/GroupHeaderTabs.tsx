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
    <section className="rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
      <div className="border-b border-[#E5E7EB] px-5 py-4 sm:px-6">
        <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
          CampusBoard — University Community
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Public Campus Group · Verified Students &amp; Administration</span>
        </p>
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
                  ? "border-[#2563EB] text-[#2563EB]"
                  : "border-transparent text-[#4B5563] hover:border-gray-300 hover:text-[#111827]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.href === "/complaints" &&
                typeof openComplaintsCount === "number" &&
                openComplaintsCount > 0 && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-[#DC2626]">
                    {openComplaintsCount}
                  </span>
                )}
              {"showLiveDot" in tab && tab.showLiveDot && (
                <span className="h-2 w-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
              )}
            </Link>
          );
        })}
      </nav>
    </section>
  );
}
