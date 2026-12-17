/**
 * Responsive 3-Column Facebook Group Layout Shell for CampusBoard.
 *
 * Composes TopNavbar, GroupHeaderTabs, LeftSidebar, Center Content, and
 * RightSidebar with automatic first-login onboarding redirect protection.
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { GroupHeaderTabs } from "@/components/shell/GroupHeaderTabs";
import { LeftSidebar } from "@/components/shell/LeftSidebar";
import { MobileBottomNav } from "@/components/shell/MobileBottomNav";
import { RightSidebar } from "@/components/shell/RightSidebar";
import { TopNavbar } from "@/components/shell/TopNavbar";
import { getMyProfile } from "@/lib/api-client";

// Props accepted by the GroupShell wrapper
interface GroupShellProps {
  children: ReactNode;
  searchValue?: string;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  selectedDepartment?: string;
  onSelectDepartment?: (department: string) => void;
  openComplaintsCount?: number;
  showGroupHeader?: boolean;
  showSidebars?: boolean;
}

// Main authenticated layout shell wrapping Feed, Complain Board, Events, and Detail
export function GroupShell({
  children,
  searchValue = "",
  searchPlaceholder,
  onSearchChange,
  selectedDepartment = "",
  onSelectDepartment,
  openComplaintsCount,
  showGroupHeader = true,
  showSidebars = true,
}: GroupShellProps) {
  const router = useRouter();

  // Load authenticated user's profile and enforce first-login onboarding gate
  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
  });

  useEffect(() => {
    if (profile && !profile.onboarding_completed) {
      router.replace("/onboarding");
    }
  }, [profile, router]);

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <TopNavbar
        profile={profile ?? null}
        searchValue={searchValue}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={onSearchChange}
      />

      <div className="mx-auto max-w-[1280px] px-4 py-5 pb-20 md:pb-5">
        {showGroupHeader && <GroupHeaderTabs openComplaintsCount={openComplaintsCount} />}

        {showSidebars ? (
          <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_300px]">
            <LeftSidebar
              profile={profile ?? null}
              selectedDepartment={selectedDepartment}
              onSelectDepartment={(dept) => onSelectDepartment?.(dept)}
            />
            <main className="min-w-0">{children}</main>
            <RightSidebar />
          </div>
        ) : (
          <main className="mx-auto mt-5 max-w-[760px]">{children}</main>
        )}
      </div>

      <MobileBottomNav openComplaintsCount={openComplaintsCount} />
    </div>
  );
}
