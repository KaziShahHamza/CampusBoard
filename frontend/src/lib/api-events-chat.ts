/**
 * REST API Helpers for Admin Events, Chat History, and Public Profiles.
 *
 * Complements api-client.ts and api-community.ts with typed endpoints for
 * Phase 7 features (Events CRUD, Live Chat history, and Public Profiles).
 */

import { apiRequest } from "@/lib/api-client";
import type {
  ChatChannelItem,
  ChatMessagesPage,
  EventCreatePayload,
  EventItem,
  EventUpdatePayload,
  PublicProfile,
} from "@/types/api";

// Create a new upcoming campus event (Admin Only)
export async function createEvent(payload: EventCreatePayload): Promise<EventItem> {
  return apiRequest<EventItem>("/events", { method: "POST", body: payload });
}

// Update an existing campus event (Admin Only)
export async function updateEvent(
  eventId: string,
  payload: EventUpdatePayload
): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${eventId}`, { method: "PATCH", body: payload });
}

// Delete a campus event (Admin Only)
export async function deleteEvent(eventId: string): Promise<void> {
  return apiRequest<void>(`/events/${eventId}`, { method: "DELETE" });
}

// Fetch all preset campus chat channels (#general, #academics, #campus-life, #help)
export async function fetchChatChannels(): Promise<ChatChannelItem[]> {
  return apiRequest<ChatChannelItem[]>("/chat/channels", { method: "GET" });
}

// Fetch cursor-paginated chat history (max 100 retained messages per channel)
export async function fetchChannelMessages(
  slug: string,
  cursor?: string | null,
  limit = 100
): Promise<ChatMessagesPage> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return apiRequest<ChatMessagesPage>(`/chat/channels/${slug}/messages?${params.toString()}`, {
    method: "GET",
  });
}

// Fetch a student's public profile along with non-anonymous posts and comments
export async function fetchPublicProfile(userId: string): Promise<PublicProfile> {
  return apiRequest<PublicProfile>(`/profiles/${userId}`, { method: "GET" });
}
