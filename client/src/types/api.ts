/**
 * Shared TypeScript API Domain Interfaces for CampusBoard.
 *
 * Mirrors the FastAPI Pydantic v2 schemas defined in docs/api-contract.md
 * across profiles, posts, comments, events, and live chat endpoints.
 */

// Authorized user role values
export type UserRole = "student" | "admin";

// Supported post board types
export type BoardType = "discussion" | "complaint";

// Supported discussion and complaint categories
export type PostCategory =
  | "academic"
  | "hostel"
  | "transport"
  | "it"
  | "campus_life"
  | "general";

// Authenticated user profile returned by GET/PATCH /api/v1/profiles/me
export interface Profile {
  id: string;
  email: string;
  full_name: string;
  department: string | null;
  batch: string | null;
  bio: string | null;
  avatar_url: string | null;
  role: UserRole;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

// Partial update payload accepted by PATCH /api/v1/profiles/me
export interface ProfileUpdatePayload {
  full_name?: string;
  department?: string;
  batch?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  onboarding_completed?: boolean;
}

// Public author summary attached to posts, comments, and chat messages
export interface AuthorSummary {
  id: string;
  full_name: string;
  department: string | null;
  batch?: string | null;
  avatar_url: string | null;
  role: UserRole;
}

// Privacy-aware post record returned by /api/v1/posts
export interface PostItem {
  id: string;
  board_type: BoardType;
  title: string;
  body: string;
  category: PostCategory;
  department: string;
  is_anonymous: boolean;
  is_solved: boolean;
  is_pinned: boolean;
  vote_score: number;
  comment_count: number;
  user_vote: -1 | 0 | 1;
  author: AuthorSummary | null;
  author_display_name: string;
  is_owner: boolean;
  created_at: string;
  updated_at: string;
}

// Paginated post feed wrapper
export interface PaginatedPosts {
  items: PostItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  has_next: boolean;
}

// Payload for creating a moderated text-only post or complaint
export interface PostCreatePayload {
  board_type: BoardType;
  title: string;
  body: string;
  category: PostCategory;
  department: string;
  is_anonymous: boolean;
}

// Vote state response returned by POST /api/v1/posts/{id}/vote
export interface PostVoteResponse {
  post_id: string;
  vote_score: number;
  user_vote: -1 | 0 | 1;
}

// Nested 1-level reply attached to a top-level comment
export interface CommentReplyItem {
  id: string;
  post_id: string;
  parent_id: string;
  body: string;
  author: AuthorSummary | null;
  is_owner: boolean;
  created_at: string;
}

// Top-level comment with 1-level nested replies
export interface CommentItem {
  id: string;
  post_id: string;
  parent_id: string | null;
  body: string;
  author: AuthorSummary | null;
  is_owner: boolean;
  created_at: string;
  replies: CommentReplyItem[];
}

// Comment list wrapper returned by GET /api/v1/posts/{id}/comments
export interface CommentListResponse {
  items: CommentItem[];
  total: number;
}

// Upcoming or past campus event record returned by /api/v1/events
export interface EventItem {
  id: string;
  created_by: string | null;
  title: string;
  description: string;
  location: string;
  organizer: string;
  starts_at: string;
  ends_at: string | null;
  rsvp_count: number;
  is_rsvped: boolean;
  created_at: string;
}

// Paginated event list wrapper
export interface PaginatedEvents {
  items: EventItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  has_next: boolean;
}

// RSVP toggle response returned by POST /api/v1/events/{id}/rsvp
export interface EventRsvpResponse {
  event_id: string;
  rsvp_count: number;
  is_rsvped: boolean;
}

// Payload for creating a campus event (Admin Only)
export interface EventCreatePayload {
  title: string;
  description: string;
  location: string;
  organizer: string;
  starts_at: string;
  ends_at?: string | null;
}

// Partial update payload for editing a campus event (Admin Only)
export type EventUpdatePayload = Partial<EventCreatePayload>;

// Preset chat channel metadata returned by GET /api/v1/chat/channels
export interface ChatChannelItem {
  id: string;
  slug: string;
  name: string;
  description: string;
}

// Serialized chat message shared between REST history and Socket.IO broadcasts
export interface ChatMessageItem {
  id: string;
  channel_slug: string;
  content: string;
  created_at: string;
  sender: AuthorSummary | null;
}

// Cursor-paginated chat message history response
export interface ChatMessagesPage {
  channel_slug: string;
  items: ChatMessageItem[];
  next_cursor: string | null;
  has_more: boolean;
}

// Lightweight post summary embedded in public/personal profile views
export interface ProfilePostSummary {
  id: string;
  board_type: BoardType;
  title: string;
  category: PostCategory;
  department: string;
  is_solved: boolean;
  is_pinned: boolean;
  vote_score: number;
  comment_count: number;
  created_at: string;
}

// Lightweight comment summary embedded in public/personal profile views
export interface ProfileCommentSummary {
  id: string;
  post_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
}

// Public student profile returned by GET /api/v1/profiles/{userId}
export interface PublicProfile {
  id: string;
  full_name: string;
  department: string | null;
  batch: string | null;
  bio: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  posts: ProfilePostSummary[];
  comments: ProfileCommentSummary[];
}

// Structured API error response from FastAPI (including MODERATION_BLOCKED)
export interface ApiErrorBody {
  detail?: string | { detail?: string; code?: string };
  code?: string;
}
