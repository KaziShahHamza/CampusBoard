/**
 * One-Click Demo Login Section Component for CampusBoard (/login).
 *
 * Displays 4 quick-access demo account buttons (1 Admin + 3 Students across
 * CSE, EEE, and BBA) matching the idempotent server demo seed script.
 */

"use client";

import { GraduationCap, Loader2, Shield } from "lucide-react";

// Metadata for a 1-click CampusBoard demo account button
export interface DemoAccountOption {
  label: string;
  name: string;
  email: string;
  role: "admin" | "student";
  badgeClass: string;
}

// Shared demo password matching server/scripts/demo_users_posts.py
export const DEMO_LOGIN_PASSWORD = "CampusBoard@2026";

// Four pre-seeded campus demo accounts (1 Admin + 3 Students)
export const DEMO_ACCOUNT_OPTIONS: readonly DemoAccountOption[] = [
  {
    label: "Admin",
    name: "Dr. Nadia Rahman",
    email: "admin@campusboard.edu",
    role: "admin",
    badgeClass: "bg-amber-100 text-[#D97706]",
  },
  {
    label: "CSE Student",
    name: "Rafiul Islam",
    email: "rafi.cse@campusboard.edu",
    role: "student",
    badgeClass: "bg-[#EFF6FF] text-[#2563EB]",
  },
  {
    label: "EEE Student",
    name: "Tanvir Ahmed",
    email: "tanvir.eee@campusboard.edu",
    role: "student",
    badgeClass: "bg-emerald-50 text-[#059669]",
  },
  {
    label: "BBA Student",
    name: "Mehzabin Chowdhury",
    email: "mehzabin.bba@campusboard.edu",
    role: "student",
    badgeClass: "bg-violet-50 text-violet-700",
  },
] as const;

// Props accepted by the DemoLoginSection component
interface DemoLoginSectionProps {
  disabled?: boolean;
  activeEmail: string | null;
  onSelectDemo: (account: DemoAccountOption) => void;
}

// Compact 2x2 grid of 1-click Demo Login buttons for instant exploration
export function DemoLoginSection({
  disabled = false,
  activeEmail,
  onSelectDemo,
}: DemoLoginSectionProps) {
  return (
    <div className="mt-5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#111827]">Quick Demo Login</span>
        <span className="text-[11px] text-[#6B7280]">1-click campus preview</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {DEMO_ACCOUNT_OPTIONS.map((account) => {
          const isLoading = activeEmail === account.email;
          const Icon = account.role === "admin" ? Shield : GraduationCap;
          return (
            <button
              key={account.email}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDemo(account)}
              aria-label={`Demo login as ${account.label} (${account.name})`}
              className="flex flex-col items-start rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]/40 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${account.badgeClass}`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{account.label}</span>
                </span>
                {isLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" aria-hidden="true" />
                )}
              </div>
              <span className="mt-1 line-clamp-1 text-xs font-medium text-[#111827]">
                {account.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
