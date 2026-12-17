/**
 * Component Tests for Phase 10 UI Elevation Components.
 *
 * Verifies MobileBottomNav route links, active state highlighting, complaint
 * badge capping, elevated GroupHeaderTabs banner, and EventCard countdown chips.
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventCard } from "@/components/events/EventCard";
import { GroupHeaderTabs } from "@/components/shell/GroupHeaderTabs";
import { MobileBottomNav } from "@/components/shell/MobileBottomNav";
import type { EventItem } from "@/types/api";

// Mutable pathname mock for testing active navigation states
let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

// Sample upcoming event fixture for countdown chip & RSVP glow tests
function buildEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: "evt-1",
    title: "Campus AI Hackathon",
    description: "Build campus tools in 24 hours.",
    organizer: "CSE Society",
    location: "Main Auditorium",
    starts_at: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    ends_at: null,
    created_by: "user-1",
    created_at: new Date().toISOString(),
    rsvp_count: 14,
    is_rsvped: false,
    ...overrides,
  };
}

describe("Phase 10 UI Elevation Components", () => {
  // Verify MobileBottomNav renders all 5 links and highlights the active route
  it("renders MobileBottomNav destinations and marks active route", () => {
    mockPathname = "/events";
    render(<MobileBottomNav openComplaintsCount={4} />);

    const nav = screen.getByRole("navigation", { name: /mobile navigation/i });
    expect(nav).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /events/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: /feed/i })).not.toHaveAttribute("aria-current");
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  // Verify openComplaintsCount badge caps display at 9+ for large counts
  it("caps MobileBottomNav complaint badge at 9+", () => {
    mockPathname = "/";
    render(<MobileBottomNav openComplaintsCount={15} />);

    expect(screen.getByText("9+")).toBeInTheDocument();
  });

  // Verify GroupHeaderTabs renders the elevated gradient cover banner and Live Campus Hub pill
  it("renders elevated GroupHeaderTabs cover banner and active tab", () => {
    mockPathname = "/complaints";
    render(<GroupHeaderTabs openComplaintsCount={3} />);

    expect(screen.getByText(/CampusBoard · University Community/i)).toBeInTheDocument();
    expect(screen.getByText(/Live Campus Hub/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /complain board/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  // Verify EventCard displays countdown chip and active RSVP state
  it("renders EventCard countdown chip and active RSVP state", () => {
    const event = buildEvent({ is_rsvped: true });
    render(
      <EventCard
        event={event}
        index={0}
        canManage={false}
        onToggleRsvp={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/In \d+ days/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /i'm going/i })).toBeInTheDocument();
  });
});
