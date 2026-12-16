/**
 * Date/Time Formatting and Category Label Helpers for CampusBoard UI.
 *
 * Provides human-friendly relative timestamps and canonical category display
 * labels shared across Feed, Complain Board, Post Detail, and Chat views.
 */

import type { PostCategory } from "@/types/api";

// Human-readable display labels for backend post categories
export const CATEGORY_LABELS: Record<PostCategory, string> = {
  academic: "Academic",
  hostel: "Hostel",
  transport: "Transport",
  it: "IT / Wi-Fi",
  campus_life: "Campus Life",
  general: "General",
};

// Ordered list of selectable categories for dropdowns and filters
export const POST_CATEGORIES: PostCategory[] = [
  "academic",
  "hostel",
  "transport",
  "it",
  "campus_life",
  "general",
];

// Format an ISO-8601 timestamp into a concise relative string (e.g., "2h ago")
export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

  if (diffSeconds < 60) return "just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
