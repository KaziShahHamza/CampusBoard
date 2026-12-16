/**
 * Community REST API Helpers for Posts, Comments, Votes, and Upcoming Events.
 *
 * Wraps apiRequest with strongly typed query-string builders and mutation
 * functions consumed by TanStack Query hooks across Feed, Complaints, and Post Detail.
 */

import { apiRequest } from "@/lib/api-client";
import type {
  BoardType,
  CommentItem,
  CommentListResponse,
  EventRsvpResponse,
  PaginatedEvents,
  PaginatedPosts,
  PostCategory,
  PostCreatePayload,
  PostItem,
  PostVoteResponse,
} from "@/types/api";

// Supported query filters for GET /api/v1/posts
export interface PostListQuery {
  board_type?: BoardType;
  department?: string;
  category?: PostCategory;
  is_solved?: boolean;
  timeframe?: "24h" | "7d" | "30d" | "all";
  sort?: "newest" | "top" | "most_commented";
  search?: string;
  page?: number;
  limit?: number;
}

// Fetch paginated posts or complaints with optional filters and search
export async function fetchPosts(query: PostListQuery = {}): Promise<PaginatedPosts> {
  const params = new URLSearchParams();
  if (query.board_type) params.set("board_type", query.board_type);
  if (query.department) params.set("department", query.department);
  if (query.category) params.set("category", query.category);
  if (query.is_solved !== undefined) params.set("is_solved", String(query.is_solved));
  if (query.timeframe && query.timeframe !== "all") params.set("timeframe", query.timeframe);
  if (query.sort) params.set("sort", query.sort);
  if (query.search && query.search.trim()) params.set("search", query.search.trim());
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));

  const qs = params.toString();
  return apiRequest<PaginatedPosts>(qs ? `/posts?${qs}` : "/posts", { method: "GET" });
}

// Fetch a single post by UUID
export async function fetchPostById(postId: string): Promise<PostItem> {
  return apiRequest<PostItem>(`/posts/${postId}`, { method: "GET" });
}

// Create a moderated text-only discussion post or complaint
export async function createPost(payload: PostCreatePayload): Promise<PostItem> {
  return apiRequest<PostItem>("/posts", { method: "POST", body: payload });
}

// Delete a post (author or admin)
export async function deletePost(postId: string): Promise<void> {
  return apiRequest<void>(`/posts/${postId}`, { method: "DELETE" });
}

// Toggle a post's solved status (author or admin)
export async function togglePostSolved(postId: string): Promise<PostItem> {
  return apiRequest<PostItem>(`/posts/${postId}/solve`, { method: "PATCH" });
}

// Toggle a post's pinned announcement status (admin only)
export async function togglePostPinned(postId: string): Promise<PostItem> {
  return apiRequest<PostItem>(`/posts/${postId}/pin`, { method: "PATCH" });
}

// Cast, switch, or clear a vote (+1, -1, 0) on a post
export async function voteOnPost(
  postId: string,
  value: -1 | 0 | 1
): Promise<PostVoteResponse> {
  return apiRequest<PostVoteResponse>(`/posts/${postId}/vote`, {
    method: "POST",
    body: { value },
  });
}

// Fetch top-level comments and 1-level nested replies for a post
export async function fetchPostComments(postId: string): Promise<CommentListResponse> {
  return apiRequest<CommentListResponse>(`/posts/${postId}/comments`, { method: "GET" });
}

// Create a moderated top-level comment or 1-level reply
export async function createComment(
  postId: string,
  body: string,
  parentId?: string | null
): Promise<CommentItem> {
  return apiRequest<CommentItem>(`/posts/${postId}/comments`, {
    method: "POST",
    body: { body, ...(parentId ? { parent_id: parentId } : {}) },
  });
}

// Delete a comment and its nested replies (author or admin)
export async function deleteComment(commentId: string): Promise<void> {
  return apiRequest<void>(`/comments/${commentId}`, { method: "DELETE" });
}

// Fetch paginated upcoming or past campus events
export async function fetchEvents(
  scope: "upcoming" | "past" = "upcoming",
  page = 1,
  limit = 20
): Promise<PaginatedEvents> {
  const params = new URLSearchParams({
    scope,
    page: String(page),
    limit: String(limit),
  });
  return apiRequest<PaginatedEvents>(`/events?${params.toString()}`, { method: "GET" });
}

// Toggle RSVP attendance for the current student on an event
export async function toggleEventRsvp(eventId: string): Promise<EventRsvpResponse> {
  return apiRequest<EventRsvpResponse>(`/events/${eventId}/rsvp`, { method: "POST" });
}
