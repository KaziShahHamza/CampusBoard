/**
 * Upcoming Events Workspace View (/events) for CampusBoard.
 *
 * Renders the GroupHeaderTabs, Upcoming/Past filter bar, open Create Event
 * button for any authenticated user, 2-column event grid, and creator/admin
 * edit/delete + RSVP mutations.
 */

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EventCard } from "@/components/events/EventCard";
import { EventModal } from "@/components/events/EventModal";
import { GroupHeaderTabs } from "@/components/shell/GroupHeaderTabs";
import { MobileBottomNav } from "@/components/shell/MobileBottomNav";
import { TopNavbar } from "@/components/shell/TopNavbar";
import { getMyProfile } from "@/lib/api-client";
import { fetchEvents, toggleEventRsvp } from "@/lib/api-community";
import { deleteEvent } from "@/lib/api-events-chat";
import type { EventItem } from "@/types/api";

// Full-width Upcoming Events page matching docs/designs/08-events-desktop.png
export function EventsView() {
  const queryClient = useQueryClient();
  // Scope toggle, search query, and admin modal state
  const [scope, setScope] = useState<"upcoming" | "past">("upcoming");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["events", scope],
    queryFn: () => fetchEvents(scope, 1, 30),
  });

  const rsvpMutation = useMutation({
    mutationFn: (eventId: string) => toggleEventRsvp(eventId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success(res.is_rsvped ? "You're going to this event!" : "RSVP removed.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "RSVP failed."),
  });

  const deleteMutation = useMutation({
    mutationFn: (eventId: string) => deleteEvent(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success("Event deleted.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Delete failed."),
  });

  const isAdmin = profile?.role === "admin";
  const normalizedSearch = search.trim().toLowerCase();
  const visibleEvents = (data?.items ?? []).filter((event) => {
    if (!normalizedSearch) return true;
    return (
      event.title.toLowerCase().includes(normalizedSearch) ||
      event.organizer.toLowerCase().includes(normalizedSearch) ||
      event.location.toLowerCase().includes(normalizedSearch)
    );
  });

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <TopNavbar
        profile={profile ?? null}
        searchValue={search}
        searchPlaceholder="Search campus events, clubs, or halls..."
        onSearchChange={setSearch}
      />

      <div className="mx-auto max-w-[1280px] space-y-5 px-4 py-5 pb-20 md:pb-5">
        <GroupHeaderTabs />

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-xs">
          <div className="inline-flex h-9 items-center rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-0.5">
            {(
              [
                { value: "upcoming", label: "Upcoming" },
                { value: "past", label: "Past Events" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setScope(opt.value)}
                className={`h-8 rounded-md px-3.5 text-xs font-semibold transition ${
                  scope === opt.value
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {profile && (
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Event</span>
            </button>
          )}
        </div>

        {/* 2-Column Event Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2" aria-busy="true">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="cb-shimmer h-14 w-14 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="cb-shimmer h-4 w-3/4 rounded-md" />
                    <div className="cb-shimmer h-3 w-1/2 rounded-md" />
                  </div>
                </div>
                <div className="cb-shimmer h-3 w-full rounded-md" />
                <div className="cb-shimmer h-8 w-28 rounded-lg" />
              </div>
            ))}
          </div>
        ) : visibleEvents.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {visibleEvents.map((event, idx) => (
              <div
                key={event.id}
                className="cb-stagger-item"
                style={{ "--stagger-index": idx } as React.CSSProperties}
              >
                <EventCard
                  event={event}
                  index={idx}
                  canManage={isAdmin || Boolean(profile?.id && event.created_by === profile.id)}
                  onToggleRsvp={(id) => rsvpMutation.mutate(id)}
                  onEdit={(ev) => {
                    setEditingEvent(ev);
                    setModalOpen(true);
                  }}
                  onDelete={(id) => deleteMutation.mutate(id)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-[#E5E7EB] bg-white p-12 text-center">
            <Calendar className="h-8 w-8 text-[#9CA3AF]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[#111827]">
              No {scope} events found
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Check back soon for campus workshops, hackathons, and club seminars.
            </p>
          </div>
        )}
      </div>

      <EventModal
        open={modalOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setModalOpen(false);
          setEditingEvent(null);
        }}
      />
      <MobileBottomNav />
    </div>
  );
}
