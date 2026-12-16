/**
 * Left Sidebar for CampusBoard 3-Column Group Layout.
 *
 * Displays the signed-in student's mini profile card and interactive
 * department filter shortcuts matching Figma 04-feed-desktop.png.
 */

"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getInitials } from "@/components/auth/AvatarPicker";
import { CAMPUS_DEPARTMENTS } from "@/lib/schemas/auth";
import type { Profile } from "@/types/api";

// Props accepted by the LeftSidebar component
interface LeftSidebarProps {
  profile: Profile | null;
  selectedDepartment: string;
  onSelectDepartment: (department: string) => void;
}

// Left column with user mini-card and department filter shortcuts
export function LeftSidebar({
  profile,
  selectedDepartment,
  onSelectDepartment,
}: LeftSidebarProps) {
  return (
    <aside className="hidden space-y-4 lg:block">
      {/* User mini-card */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-blue-200 bg-[#EFF6FF] text-sm font-bold text-[#2563EB]">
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
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#111827]">
              {profile?.full_name || "Campus Student"}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {profile?.department && (
                <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                  {profile.department}
                  {profile.batch ? ` · ${profile.batch}` : ""}
                </span>
              )}
            </div>
          </div>
        </div>

        <Link
          href="/profile"
          className="mt-4 flex items-center justify-center gap-1.5 border-t border-[#E5E7EB] pt-3 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          <span>View Student Profile</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Department filter shortcuts */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
        <h2 className="px-2 text-sm font-bold text-[#111827]">Departments</h2>
        <ul className="mt-2.5 space-y-1">
          <li>
            <button
              type="button"
              onClick={() => onSelectDepartment("")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition ${
                selectedDepartment === ""
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  selectedDepartment === "" ? "bg-[#2563EB]" : "bg-[#9CA3AF]"
                }`}
              />
              <span>All Departments</span>
            </button>
          </li>
          {CAMPUS_DEPARTMENTS.map((dept) => {
            const isSelected = selectedDepartment === dept;
            return (
              <li key={dept}>
                <button
                  type="button"
                  onClick={() => onSelectDepartment(dept)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition ${
                    isSelected
                      ? "bg-[#EFF6FF] text-[#2563EB]"
                      : "text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-[#2563EB]" : "bg-[#9CA3AF]"
                    }`}
                  />
                  <span>{dept}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
