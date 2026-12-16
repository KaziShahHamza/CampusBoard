/**
 * Right Sidebar for CampusBoard 3-Column Group Layout.
 *
 * Displays the live "Next Upcoming Event" preview card (with RSVP toggle) and
 * the Community Guidelines / AI & Slang Moderation notice matching Figma PNGs.
 */

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Clock, MapPin, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { fetchEvents, toggleEventRsvp } from "@/lib/api-community";

// Format an ISO timestamp into month abbreviation, day number, and readable time
function formatEventDateParts(iso: string): { month: string; day: string; fullTime: string } {
  const date = new Date(iso);
  return {
    month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: String(date.getDate()),
    fullTime: date.toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

// Right sidebar widgets for upcoming event preview and moderation rules
export function RightSidebar() {
  const queryClient = useQueryClient();

  // Fetch the nearest upcoming campus event
  const { data } = useQuery({
    queryKey: ["events", "upcoming", "sidebar"],
    queryFn: () => fetchEvents("upcoming", 1, 1),
  });

  const nextEvent = data?.items[0] ?? null;

  // Toggle RSVP on the highlighted upcoming event
  const rsvpMutation = useMutation({
    mutationFn: (eventId: string) => toggleEventRsvp(eventId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success(res.is_rsvped ? "Marked as Interested!" : "RSVP removed.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not update RSVP.");
    },
  });

  return (
    <aside className="hidden space-y-4 xl:block">
      {/* Next Upcoming Event card */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#111827]">Next Upcoming Event</h2>
          <Link href="/events" className="text-xs font-semibold text-[#2563EB] hover:underline">
            See all
          </Link>
        </div>

        {nextEvent ? (
          <div className="mt-4">
            {(() => {
              const parts = formatEventDateParts(nextEvent.starts_at);
              return (
                <>
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                      <span className="text-[10px] font-bold leading-none">{parts.month}</span>
                      <span className="mt-0.5 text-lg font-bold leading-none">{parts.day}</span>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-[#111827]">
                      {nextEvent.title}
                    </h3>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-[#4B5563]">
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" aria-hidden="true" />
                      <span>{parts.fullTime}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" aria-hidden="true" />
                      <span className="truncate">
                        {nextEvent.location} · {nextEvent.rsvp_count} Going
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={rsvpMutation.isPending}
                    onClick={() => rsvpMutation.mutate(nextEvent.id)}
                    className={`mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${
                      nextEvent.is_rsvped
                        ? "bg-[#2563EB] text-white hover:bg-blue-700"
                        : "bg-[#EFF6FF] text-[#2563EB] hover:bg-blue-100"
                    }`}
                  >
                    <Star
                      className={`h-4 w-4 ${nextEvent.is_rsvped ? "fill-current" : ""}`}
                      aria-hidden="true"
                    />
                    <span>{nextEvent.is_rsvped ? "Going" : "Interested"}</span>
                  </button>
                </>
              );
            })()}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center rounded-lg bg-[#F9FAFB] px-4 py-6 text-center">
            <Calendar className="h-6 w-6 text-[#9CA3AF]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#6B7280]">No upcoming campus events yet.</p>
          </div>
        )}
      </div>

      {/* Community Guidelines & AI Moderation card */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm font-bold text-[#111827]">Community Guidelines</h2>
        </div>

        <div className="mt-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
          <p className="text-xs font-semibold text-[#111827]">AI &amp; Slang Moderation Active</p>
          <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
            Posts, comments, and chats are screened for English &amp; Bangla slang, harassment, and
            abuse before publishing.
          </p>
        </div>

        <ul className="mt-3.5 space-y-2 text-xs text-[#4B5563]">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
            <span>Keep posts constructive &amp; text-focused</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
            <span>Use Complain Board (or Anonymous mode) for campus issues</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
            <span>Mark questions and complaints Solved once resolved</span>
          </li>
        </ul>

        <p className="mt-4 border-t border-[#E5E7EB] pt-3 text-center text-[11px] text-[#6B7280]">
          Moderated by CampusBoard Safety AI
        </p>
      </div>
    </aside>
  );
}
