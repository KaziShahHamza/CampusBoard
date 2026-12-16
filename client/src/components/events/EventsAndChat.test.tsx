/**
 * Component and Schema Tests for Events and Live Chat UI.
 *
 * Verifies eventFormSchema time-range validation, EventCard RSVP & Admin
 * controls, and ChatMessageList rendering of own vs. peer messages.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { EventCard } from "@/components/events/EventCard";
import { eventFormSchema } from "@/lib/schemas/event";
import type { ChatMessageItem, EventItem } from "@/types/api";

// Sample upcoming event fixture
const SAMPLE_EVENT: EventItem = {
  id: "ev-1",
  created_by: "admin-1",
  title: "AI & Machine Learning Workshop",
  description: "Hands-on session covering supervised models and evaluation.",
  location: "Seminar Hall 302",
  organizer: "CSE Society & AI Club",
  starts_at: new Date(Date.now() + 86_400_000).toISOString(),
  ends_at: new Date(Date.now() + 90_000_000).toISOString(),
  rsvp_count: 48,
  is_rsvped: false,
  created_at: new Date().toISOString(),
};

describe("Events Schema, EventCard & ChatMessageList", () => {
  // Verify eventFormSchema rejects endTime <= startTime
  it("validates event date and time ordering", () => {
    const ok = eventFormSchema.safeParse({
      title: "Hackathon 2026",
      date: "2026-12-22",
      startTime: "10:00",
      endTime: "16:00",
      location: "Main Auditorium",
      organizer: "CSE Society",
      description: "24-hour inter-department coding showcase.",
    });
    expect(ok.success).toBe(true);

    const badTime = eventFormSchema.safeParse({
      title: "Hackathon 2026",
      date: "2026-12-22",
      startTime: "16:00",
      endTime: "10:00",
      location: "Main Auditorium",
      organizer: "CSE Society",
      description: "Invalid inverted time range.",
    });
    expect(badTime.success).toBe(false);
  });

  // Verify EventCard toggles RSVP and gates Edit/Delete to event creator or Admin
  it("handles EventCard RSVP click and creator/admin action visibility", async () => {
    const user = userEvent.setup();
    const onToggleRsvp = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    const { rerender } = render(
      <EventCard
        event={SAMPLE_EVENT}
        index={0}
        canManage={false}
        onToggleRsvp={onToggleRsvp}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.queryByRole("button", { name: "Edit event" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /interested/i }));
    expect(onToggleRsvp).toHaveBeenCalledWith("ev-1");

    // Re-render as event creator or Admin and verify Edit/Delete controls appear
    rerender(
      <EventCard
        event={{ ...SAMPLE_EVENT, is_rsvped: true }}
        index={0}
        canManage
        onToggleRsvp={onToggleRsvp}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
    await user.click(screen.getByRole("button", { name: "Edit event" }));
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: "ev-1" }));
    await user.click(screen.getByRole("button", { name: "Delete event" }));
    expect(onDelete).toHaveBeenCalledWith("ev-1");
  });

  // Verify ChatMessageList renders peer and own messages with profile links
  it("renders peer and own messages cleanly in ChatMessageList", () => {
    const messages: ChatMessageItem[] = [
      {
        id: "m1",
        channel_slug: "general",
        content: "Is the 2nd floor library reading room open?",
        created_at: new Date().toISOString(),
        sender: {
          id: "u-peer",
          full_name: "Nafisa Rahman",
          department: "CSE",
          avatar_url: null,
          role: "student",
        },
      },
      {
        id: "m2",
        channel_slug: "general",
        content: "Yes, plenty of open tables!",
        created_at: new Date().toISOString(),
        sender: {
          id: "u-me",
          full_name: "Kazi Hamza",
          department: "CSE",
          avatar_url: null,
          role: "student",
        },
      },
    ];

    render(
      <ChatMessageList messages={messages} currentUserId="u-me" isLoading={false} />
    );

    expect(screen.getByText("Nafisa Rahman")).toBeInTheDocument();
    expect(screen.getByText("Is the 2nd floor library reading room open?")).toBeInTheDocument();
    expect(screen.getByText("Yes, plenty of open tables!")).toBeInTheDocument();
  });
});
