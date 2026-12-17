/**
 * Sticky Mobile Bottom Navigation Bar for CampusBoard.
 *
 * Provides thumb-friendly navigation on mobile viewports (md:hidden) across
 * Feed, Complaints, Events, Live Chat, and Profile with active state pills.
 */

"use client";

import { AlertTriangle, Calendar, Home, MessageSquare, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Props accepted by the MobileBottomNav component
interface MobileBottomNavProps {
  openComplaintsCount?: number;
}

// Primary mobile navigation destinations matching CampusBoard core views
const MOBILE_NAV_ITEMS = [
  { href: "/", label: "Feed", icon: Home },
  { href: "/complaints", label: "Complaints", icon: AlertTriangle },
  { href: "/events", label: "Events", icon: Calendar },
  { href: "/chat", label: "Chat", icon: MessageSquare, showLiveDot: true },
  { href: "/profile", label: "Profile", icon: User },
] as const;

// Sticky frosted bottom navigation bar visible only on mobile screens
export function MobileBottomNav({ openComplaintsCount }: MobileBottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB]/80 bg-white/90 backdrop-blur-md md:hidden dark:border-slate-800/80 dark:bg-slate-900/90"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1 py-1.5">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors duration-150 ${
                isActive
                  ? "bg-blue-50/90 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400"
                  : "text-[#6B7280] hover:text-[#111827] dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {item.href === "/complaints" &&
                  typeof openComplaintsCount === "number" &&
                  openComplaintsCount > 0 && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                      {openComplaintsCount > 9 ? "9+" : openComplaintsCount}
                    </span>
                  )}
                {"showLiveDot" in item && item.showLiveDot && (
                  <span
                    className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-[#16A34A] ring-2 ring-white dark:ring-slate-900"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
