/**
 * Upcoming Event Card Component for CampusBoard (/events).
 *
 * Matches docs/designs/08-events-desktop.png with a decorative date/organizer
 * gradient panel, event metadata, live RSVP toggle, and creator/admin controls.
 */

"use client";

import { Calendar, Check, Clock, Edit3, MapPin, Star, Trash2 } from "lucide-react";
import type { EventItem } from "@/types/api";

// Props accepted by the EventCard component
interface EventCardProps {
  event: EventItem;
  index: number;
  canManage: boolean;
  onToggleRsvp: (eventId: string) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (eventId: string) => void;
}

// Deterministic gradient palettes matching Figma 08-events-desktop.png
const EVENT_GRADIENTS = [
  "from-blue-700 to-sky-500",
  "from-emerald-700 to-teal-500",
  "from-amber-700 to-orange-500",
  "from-indigo-700 to-violet-500",
] as const;

// Format start/end timestamps into concise display labels
function formatEventSchedule(startsAt: string, endsAt: string | null) {
  const start = new Date(startsAt);
  const month = start.toLocaleString("en-US", { month: "short" }).toUpperCase();
  const day = String(start.getDate());
  const dateLabel = start.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const startTime = start.toLocaleString("en-US", { hour: "numeric", minute: "2-digit" });
  const endTime = endsAt
    ? new Date(endsAt).toLocaleString("en-US", { hour: "numeric", minute: "2-digit" })
    : null;

  return {
    month,
    day,
    timeRange: endTime ? `${dateLabel} · ${startTime} – ${endTime}` : `${dateLabel} · ${startTime}`,
  };
}

// Compute a concise relative countdown chip label and visual tone for an event
function getCountdownChip(startsAt: string): { label: string; className: string } {
  const diffMs = new Date(startsAt).getTime() - Date.now();
  if (diffMs <= 0) {
    return {
      label: "Ended",
      className: "bg-gray-100 text-[#6B7280] dark:bg-slate-800 dark:text-slate-400",
    };
  }
  const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
  if (diffHours <= 24) {
    return {
      label: diffHours <= 1 ? "Starting soon" : `In ${diffHours}h`,
      className: "bg-emerald-50 text-[#16A34A] ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/50",
    };
  }
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 7) {
    return {
      label: diffDays === 1 ? "Tomorrow" : `In ${diffDays} days`,
      className: "bg-amber-50 text-[#D97706] ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/50",
    };
  }
  return {
    label: `In ${diffDays} days`,
    className: "bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300",
  };
}

// Event card displaying schedule, venue, RSVP button, and creator/admin actions
export function EventCard({
  event,
  index,
  canManage,
  onToggleRsvp,
  onEdit,
  onDelete,
}: EventCardProps) {
  const gradient = EVENT_GRADIENTS[index % EVENT_GRADIENTS.length];
  const schedule = formatEventSchedule(event.starts_at, event.ends_at);
  const countdown = getCountdownChip(event.starts_at);

  return (
    <article className="cb-card-interactive flex flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs hover:border-gray-300 sm:flex-row">
      {/* Left accent date panel */}
      <div
        className={`flex shrink-0 flex-col items-center justify-center bg-gradient-to-br ${gradient} px-5 py-6 text-center text-white sm:w-40`}
      >
        <Calendar className="mb-2 h-6 w-6 opacity-85" aria-hidden="true" />
        <span className="text-xs font-bold tracking-wider uppercase">{schedule.month}</span>
        <span className="text-3xl font-bold leading-tight">{schedule.day}</span>
        <span className="mt-2 line-clamp-2 text-[11px] font-medium text-white/90">
          {event.organizer}
        </span>
      </div>

      {/* Right event details */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                {schedule.month} {schedule.day}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${countdown.className}`}
              >
                {countdown.label}
              </span>
              <span className="text-xs font-medium text-[#6B7280]">{event.organizer}</span>
            </div>

            {canManage && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  aria-label="Edit event"
                  className="rounded-lg p-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#111827]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(event.id)}
                  aria-label="Delete event"
                  className="rounded-lg p-1.5 text-[#6B7280] hover:bg-red-50 hover:text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <h2 className="mt-2 text-base font-bold text-[#111827]">{event.title}</h2>

          <div className="mt-2 space-y-1 text-xs text-[#4B5563]">
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" aria-hidden="true" />
              <span>{schedule.timeRange}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" aria-hidden="true" />
              <span>{event.location}</span>
            </p>
          </div>

          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#4B5563]">
            {event.description}
          </p>
        </div>

        {/* Footer RSVP row */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3.5">
          <span className="text-xs font-semibold text-[#111827]">
            {event.rsvp_count} {event.rsvp_count === 1 ? "Student Going" : "Students Going"}
          </span>

          <button
            type="button"
            onClick={() => onToggleRsvp(event.id)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-all duration-150 active:scale-95 ${
              event.is_rsvped
                ? "bg-[#2563EB] text-white shadow-md shadow-blue-500/30 ring-2 ring-[#2563EB]/25 hover:bg-blue-700"
                : "border border-[#E5E7EB] bg-white text-[#111827] hover:bg-gray-50"
            }`}
          >
            {event.is_rsvped ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>I&apos;m Going</span>
              </>
            ) : (
              <>
                <Star className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Interested</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
