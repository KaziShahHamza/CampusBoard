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

// Structured API error response from FastAPI (including MODERATION_BLOCKED)
export interface ApiErrorBody {
  detail?: string | { detail?: string; code?: string };
  code?: string;
}
