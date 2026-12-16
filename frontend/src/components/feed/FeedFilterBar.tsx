/**
 * Feed & Complain Board Filter and Sort Bar Component.
 *
 * Provides Category dropdown, All/Open/Solved segmented filter, Timeframe
 * selector, and Sort selector matching Figma 04-feed-desktop.png.
 */

"use client";

import { ChevronDown } from "lucide-react";
import { CATEGORY_LABELS, POST_CATEGORIES } from "@/lib/format-time";
import type { PostCategory } from "@/types/api";

// Filter state managed by CommunityFeedView
export interface FeedFilters {
  category: PostCategory | "";
  solvedStatus: "all" | "open" | "solved";
  timeframe: "all" | "24h" | "7d" | "30d";
  sort: "newest" | "top" | "most_commented";
}

// Props accepted by the FeedFilterBar component
interface FeedFilterBarProps {
  filters: FeedFilters;
  onChange: (next: FeedFilters) => void;
}

// Horizontal filter & sort controls for Discussion Feed and Complain Board
export function FeedFilterBar({ filters, onChange }: FeedFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-xs">
      {/* Category dropdown */}
      <div className="relative">
        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) =>
            onChange({ ...filters, category: e.target.value as PostCategory | "" })
          }
          className="h-9 appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 text-xs font-medium text-[#111827] focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">Category: All</option>
          {POST_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
          aria-hidden="true"
        />
      </div>

      {/* Solved status segmented toggle */}
      <div
        role="group"
        aria-label="Filter by solved status"
        className="inline-flex h-9 items-center rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-0.5"
      >
        {(
          [
            { value: "all", label: "All" },
            { value: "open", label: "Open" },
            { value: "solved", label: "Solved" },
          ] as const
        ).map((opt) => {
          const active = filters.solvedStatus === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ ...filters, solvedStatus: opt.value })}
              className={`h-8 rounded-md px-3 text-xs font-medium transition ${
                active
                  ? "bg-white text-[#111827] shadow-xs"
                  : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Timeframe selector */}
      <div className="relative">
        <select
          aria-label="Filter by timeframe"
          value={filters.timeframe}
          onChange={(e) =>
            onChange({
              ...filters,
              timeframe: e.target.value as FeedFilters["timeframe"],
            })
          }
          className="h-9 appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 text-xs font-medium text-[#111827] focus:border-[#2563EB] focus:outline-none"
        >
          <option value="all">All Time</option>
          <option value="24h">Today (24h)</option>
          <option value="7d">This Week</option>
          <option value="30d">This Month</option>
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
          aria-hidden="true"
        />
      </div>

      {/* Sort selector */}
      <div className="relative ml-auto">
        <select
          aria-label="Sort posts"
          value={filters.sort}
          onChange={(e) =>
            onChange({ ...filters, sort: e.target.value as FeedFilters["sort"] })
          }
          className="h-9 appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 text-xs font-medium text-[#111827] focus:border-[#2563EB] focus:outline-none"
        >
          <option value="newest">Sort: Newest</option>
          <option value="top">Sort: Most Upvoted</option>
          <option value="most_commented">Sort: Most Commented</option>
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
