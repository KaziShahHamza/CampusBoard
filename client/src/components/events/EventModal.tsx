/**
 * Admin Create / Edit Event Modal Component for CampusBoard.
 *
 * Matches docs/designs/08-create-event-modal-desktop.png with React Hook Form
 * + Zod validation, date/time pickers, and TanStack Query mutations.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin, Users, X } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createEvent, updateEvent } from "@/lib/api-events-chat";
import { eventFormSchema, type EventFormValues } from "@/lib/schemas/event";
import type { EventItem } from "@/types/api";

// Props accepted by the Admin EventModal dialog
interface EventModalProps {
  open: boolean;
  editingEvent?: EventItem | null;
  onClose: () => void;
}

// Convert an ISO timestamp into local YYYY-MM-DD and HH:MM form inputs
function splitIsoToLocal(iso: string): { date: string; time: string } {
  const dt = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`,
    time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
  };
}

// Admin-only modal for creating or editing Upcoming Events
export function EventModal({ open, editingEvent, onClose }: EventModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(editingEvent);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: "",
      date: "",
      startTime: "10:00",
      endTime: "12:00",
      location: "",
      organizer: "",
      description: "",
    },
  });

  // Sync form fields whenever modal opens or target event changes
  useEffect(() => {
    if (!open) return;
    if (editingEvent) {
      const startParts = splitIsoToLocal(editingEvent.starts_at);
      const endParts = editingEvent.ends_at ? splitIsoToLocal(editingEvent.ends_at) : null;
      reset({
        title: editingEvent.title,
        date: startParts.date,
        startTime: startParts.time,
        endTime: endParts?.time ?? "",
        location: editingEvent.location,
        organizer: editingEvent.organizer,
        description: editingEvent.description,
      });
    } else {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const { date } = splitIsoToLocal(tomorrow.toISOString());
      reset({
        title: "",
        date,
        startTime: "14:00",
        endTime: "16:30",
        location: "",
        organizer: "",
        description: "",
      });
    }
  }, [open, editingEvent, reset]);

  // Save event via POST or PATCH /api/v1/events
  const saveMutation = useMutation({
    mutationFn: async (values: EventFormValues) => {
      const startsAt = new Date(`${values.date}T${values.startTime}:00`).toISOString();
      const endsAt = values.endTime
        ? new Date(`${values.date}T${values.endTime}:00`).toISOString()
        : null;
      const payload = {
        title: values.title,
        description: values.description,
        location: values.location,
        organizer: values.organizer,
        starts_at: startsAt,
        ends_at: endsAt,
      };
      return editingEvent ? updateEvent(editingEvent.id, payload) : createEvent(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success(isEditing ? "Event updated." : "Event published.");
      onClose();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not save event.");
    },
  });

  if (!open) return null;

  const descriptionText = watch("description") || "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-xl border border-[#E5E7EB] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <h2 id="event-modal-title" className="text-lg font-bold text-[#111827]">
              {isEditing ? "Edit Event" : "Create Event"}
            </h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
              Admin Only
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#4B5563] hover:bg-gray-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
          noValidate
          className="space-y-4 px-6 py-5"
        >
          {/* Title */}
          <div>
            <label htmlFor="event-title" className="block text-xs font-semibold text-[#111827]">
              Event Title
            </label>
            <input
              id="event-title"
              type="text"
              placeholder="AI & Machine Learning Workshop Series"
              {...register("title")}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] px-3.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Date, Start Time, End Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="event-date" className="block text-xs font-semibold text-[#111827]">
                Date
              </label>
              <input
                id="event-date"
                type="date"
                {...register("date")}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.date.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-start" className="block text-xs font-semibold text-[#111827]">
                Start Time
              </label>
              <input
                id="event-start"
                type="time"
                {...register("startTime")}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="event-end" className="block text-xs font-semibold text-[#111827]">
                End Time
              </label>
              <input
                id="event-end"
                type="time"
                {...register("endTime")}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
              {errors.endTime && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.endTime.message}
                </p>
              )}
            </div>
          </div>

          {/* Location & Organizer */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-location"
                className="block text-xs font-semibold text-[#111827]"
              >
                Campus Location
              </label>
              <div className="relative mt-1.5">
                <MapPin
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                  aria-hidden="true"
                />
                <input
                  id="event-location"
                  type="text"
                  placeholder="Seminar Hall 302"
                  {...register("location")}
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] pl-9 pr-3 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              {errors.location && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.location.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="event-organizer"
                className="block text-xs font-semibold text-[#111827]"
              >
                Organizer / Host Club
              </label>
              <input
                id="event-organizer"
                type="text"
                placeholder="CSE Society & AI Club"
                {...register("organizer")}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] px-3.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
              {errors.organizer && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.organizer.message}
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="event-description"
                className="block text-xs font-semibold text-[#111827]"
              >
                Description
              </label>
              <span className="text-xs text-[#6B7280]">{descriptionText.length} / 4000</span>
            </div>
            <textarea
              id="event-description"
              rows={3}
              placeholder="Share agenda, prerequisites, and speaker details..."
              {...register("description")}
              className="mt-1.5 w-full resize-none rounded-lg border border-[#E5E7EB] p-3 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs text-[#4B5563]">
            <Users className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
            <span>Live student RSVP tracking is enabled automatically.</span>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E7EB] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? "Save Changes" : "Publish Event"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
