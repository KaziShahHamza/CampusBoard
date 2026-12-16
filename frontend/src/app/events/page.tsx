/**
 * Upcoming Events Page Route (/events) for CampusBoard.
 *
 * Renders the client EventsView workspace with RSVP toggles and Admin CRUD.
 */

import type { Metadata } from "next";
import { EventsView } from "@/components/events/EventsView";

// Page metadata for /events
export const metadata: Metadata = {
  title: "Upcoming Events — CampusBoard",
  description: "Discover and RSVP to upcoming university workshops, hackathons, and seminars.",
};

// Server Component entry for /events
export default function EventsPage() {
  return <EventsView />;
}
