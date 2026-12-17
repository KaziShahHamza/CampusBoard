/**
 * Canonical Text-Only Post Card Component for CampusBoard.
 *
 * Matches docs/designs/00-component-library.png, 04-feed-desktop.png, and
 * 05-complaints-desktop.png with anonymous complaint masking, upvote/downvote
 * controls, solved/pinned toggles, and author/admin delete actions.
 */

"use client";

import {
  ArrowBigDown,
  ArrowBigUp,
  CheckCircle2,
  EyeOff,
  MessageSquare,
  Pin,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { getInitials } from "@/components/auth/AvatarPicker";
import { CATEGORY_LABELS, formatRelativeTime } from "@/lib/format-time";
import type { PostItem } from "@/types/api";

// Props accepted by the PostCard component
interface PostCardProps {
  post: PostItem;
  isAdmin?: boolean;
  isDetailView?: boolean;
  onVote: (postId: string, value: -1 | 0 | 1) => void;
  onToggleSolved: (postId: string) => void;
  onTogglePinned: (postId: string) => void;
  onDelete: (postId: string) => void;
}

// Text-only discussion or complaint card with interactive vote and status controls
export function PostCard({
  post,
  isAdmin = false,
  isDetailView = false,
  onVote,
  onToggleSolved,
  onTogglePinned,
  onDelete,
}: PostCardProps) {
  const router = useRouter();
  const canModify = post.is_owner || isAdmin;

  // Navigate to the post detail view when clicking anywhere outside interactive controls
  const handleCardClick = (e: MouseEvent<HTMLElement>) => {
    if (isDetailView) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button, input, textarea, select")) return;
    if (typeof window !== "undefined" && window.getSelection()?.toString()) return;
    router.push(`/posts/${post.id}`);
  };

  // Toggle upvote (+1) or clear (0) when already upvoted
  const handleUpvote = () => {
    onVote(post.id, post.user_vote === 1 ? 0 : 1);
  };

  // Toggle downvote (-1) or clear (0) when already downvoted
  const handleDownvote = () => {
    onVote(post.id, post.user_vote === -1 ? 0 : -1);
  };

  return (
    <article
      onClick={handleCardClick}
      className={`cb-card-interactive rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs hover:border-gray-300 ${
        !isDetailView ? "cursor-pointer" : ""
      } ${post.is_pinned ? "border-l-4 border-l-[#D97706]" : ""}`}
    >
      {/* Header row: author metadata + status badges */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {post.is_anonymous ? (
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4F46E5]"
              aria-hidden="true"
            >
              <EyeOff className="h-4 w-4" />
            </span>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EFF6FF] text-xs font-bold text-[#2563EB]">
              {post.author?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.author.avatar_url}
                  alt={post.author_display_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(post.author_display_name)
              )}
            </span>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {post.is_anonymous || !post.author ? (
                <span className="text-sm font-semibold text-[#4F46E5]">
                  {post.author_display_name}
                </span>
              ) : (
                <Link
                  href={`/users/${post.author.id}`}
                  className="text-sm font-semibold text-[#111827] hover:text-[#2563EB] hover:underline"
                >
                  {post.author_display_name}
                </Link>
              )}

              <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                {post.department}
              </span>

              {post.author?.role === "admin" && !post.is_anonymous && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-[#D97706]">
                  Admin
                </span>
              )}
            </div>

            <p className="mt-0.5 text-xs text-[#6B7280]">
              {formatRelativeTime(post.created_at)}
              {post.is_anonymous ? " · Identity hidden from peers" : ""}
            </p>
          </div>
        </div>

        {/* Status pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {post.is_pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
              <Pin className="h-3 w-3" aria-hidden="true" />
              Pinned
            </span>
          )}
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              post.board_type === "complaint"
                ? "bg-[#FEE2E2] text-[#DC2626]"
                : "bg-gray-100 text-[#4B5563]"
            }`}
          >
            {post.board_type === "complaint" ? "Complaint" : "Discussion"}
          </span>
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB]">
            {CATEGORY_LABELS[post.category]}
          </span>
          {post.is_solved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Solved
            </span>
          )}
        </div>
      </div>

      {/* Text-only post title and body */}
      <div className="mt-3.5">
        {isDetailView ? (
          <h1 className="text-xl font-bold leading-snug text-[#111827]">{post.title}</h1>
        ) : (
          <Link
            href={`/posts/${post.id}`}
            className="block text-lg font-semibold leading-snug text-[#111827] hover:text-[#2563EB]"
          >
            {post.title}
          </Link>
        )}
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-[#374151]">
          {post.body}
        </p>
      </div>

      {/* Footer action bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3.5">
        <div className="flex items-center gap-3">
          {/* Upvote / Downvote counter pill with clear hover and active states */}
          <div
            className={`inline-flex h-9 items-center gap-0.5 rounded-full border p-0.5 transition-colors ${
              post.user_vote === 1
                ? "border-[#2563EB]/40 bg-[#EFF6FF]"
                : post.user_vote === -1
                  ? "border-[#DC2626]/40 bg-red-50"
                  : "border-[#E5E7EB] bg-[#F9FAFB]"
            }`}
          >
            <button
              type="button"
              onClick={handleUpvote}
              aria-label="Upvote post"
              aria-pressed={post.user_vote === 1}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-150 active:scale-90 ${
                post.user_vote === 1
                  ? "bg-[#2563EB] text-white shadow-xs hover:bg-blue-700"
                  : "text-[#4B5563] hover:bg-blue-100 hover:text-[#2563EB] dark:hover:bg-blue-500/20"
              }`}
            >
              <ArrowBigUp
                className={`h-4 w-4 ${post.user_vote === 1 ? "fill-current" : ""}`}
                aria-hidden="true"
              />
            </button>
            <span
              key={post.vote_score}
              className={`cb-vote-pop min-w-[26px] px-1 text-center text-xs font-bold tabular-nums ${
                post.user_vote === 1
                  ? "text-[#2563EB]"
                  : post.user_vote === -1
                    ? "text-[#DC2626]"
                    : "text-[#111827]"
              }`}
            >
              {post.vote_score}
            </span>
            <button
              type="button"
              onClick={handleDownvote}
              aria-label="Downvote post"
              aria-pressed={post.user_vote === -1}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-150 active:scale-90 ${
                post.user_vote === -1
                  ? "bg-[#DC2626] text-white shadow-xs hover:bg-red-700"
                  : "text-[#4B5563] hover:bg-red-100 hover:text-[#DC2626] dark:hover:bg-red-500/20"
              }`}
            >
              <ArrowBigDown
                className={`h-4 w-4 ${post.user_vote === -1 ? "fill-current" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Comment count link */}
          <Link
            href={`/posts/${post.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#2563EB]"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>
              {post.comment_count} {post.comment_count === 1 ? "Comment" : "Comments"}
            </span>
          </Link>
        </div>

        {/* Author & Admin actions */}
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onTogglePinned(post.id)}
              aria-label={post.is_pinned ? "Unpin post" : "Pin post"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                post.is_pinned
                  ? "border-amber-200 bg-amber-50 text-[#D97706]"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-gray-50"
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{post.is_pinned ? "Pinned" : "Pin"}</span>
            </button>
          )}

          {canModify && (
            <>
              <button
                type="button"
                onClick={() => onToggleSolved(post.id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                  post.is_solved
                    ? "bg-[#DCFCE7] text-[#16A34A] hover:bg-green-200/70"
                    : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-gray-50"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{post.is_solved ? "Solved" : "Mark Solved"}</span>
              </button>

              <button
                type="button"
                onClick={() => onDelete(post.id)}
                aria-label="Delete post"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] transition hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
