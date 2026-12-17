/**
 * Persistent Top Navigation Bar for CampusBoard Group Shell.
 *
 * Renders the CampusBoard brand logo, live search input, and authenticated
 * user menu dropdown (My Profile & Sign Out) matching Figma 04-feed-desktop.
 */

"use client";

import { ChevronDown, LogOut, Search, Shield, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { getInitials } from "@/components/auth/AvatarPicker";
import { BrandLogo } from "@/components/shell/BrandLogo";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/api";

// Props accepted by the TopNavbar component
interface TopNavbarProps {
  profile: Profile | null;
  searchValue?: string;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
}

// Sticky 64px top navigation bar shared across authenticated CampusBoard views
export function TopNavbar({
  profile,
  searchValue = "",
  searchPlaceholder = "Search discussions, complaints, or departments...",
  onSearchChange,
}: TopNavbarProps) {
  const router = useRouter();
  // User profile dropdown visibility state
  const [menuOpen, setMenuOpen] = useState(false);

  // Sign out of Supabase Auth and redirect to /login
  const handleSignOut = async () => {
    setMenuOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success("Signed out.");
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#E5E7EB]/80 bg-white/85 shadow-2xs backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-900/85">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-4">
        {/* Brand logo */}
        <Link href="/" className="group flex shrink-0 items-center">
          <BrandLogo size="md" />
        </Link>

        {/* Centered search bar */}
        <div className="hidden max-w-md flex-1 md:block">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Search campus posts"
              className="h-10 w-full rounded-full border border-[#E5E7EB] bg-[#F3F4F6] pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
        </div>

        {/* Theme toggle & user avatar menu */}
        <div className="relative flex items-center gap-2.5">
          <ThemeToggle variant="navbar" />

          {profile?.role === "admin" && (
            <span className="hidden items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700 sm:inline-flex">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </span>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-1 pl-1 pr-3 text-sm font-medium text-[#111827] transition hover:bg-gray-50"
          >
            <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#2563EB] text-xs font-bold text-white">
              {profile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(profile?.full_name || "CB")
              )}
            </span>
            <span className="hidden max-w-[130px] truncate sm:inline">
              {profile?.full_name || "Student"}
            </span>
            <ChevronDown className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-12 w-48 rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-lg"
            >
              <Link
                href="/profile"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#111827] hover:bg-gray-100"
              >
                <User className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                My Profile
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#DC2626] hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
