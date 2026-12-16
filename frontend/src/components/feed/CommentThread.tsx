/**
 * 1-Level Nested Comment Thread Component for CampusBoard Post Detail.
 *
 * Implements top-level comment submission, 1-level inline reply composers,
 * React Hook Form + Zod validation, inline AI/slang moderation error banners,
 * and author/admin comment deletion matching docs/designs/07-post-detail-desktop.png.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CornerDownRight, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { getInitials } from "@/components/auth/AvatarPicker";
import { ReplyComposer } from "@/components/feed/ReplyComposer";
import { ApiError } from "@/lib/api-client";
import { createComment, deleteComment, fetchPostComments } from "@/lib/api-community";
import { formatRelativeTime } from "@/lib/format-time";
import { createCommentSchema, type CreateCommentFormValues } from "@/lib/schemas/post";
import type { Profile } from "@/types/api";

// Props accepted by the CommentThread component
interface CommentThreadProps {
  postId: string;
  currentUser: Profile | null;
}

// Comments section displaying composer and 1-level nested comment threads
export function CommentThread({ postId, currentUser }: CommentThreadProps) {
  const queryClient = useQueryClient();
  // Currently active top-level comment ID for inline reply box
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  // Inline moderation error for the top-level comment composer
  const [moderationError, setModerationError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["comments", postId],
    queryFn: () => fetchPostComments(postId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateCommentFormValues>({
    resolver: zodResolver(createCommentSchema),
    defaultValues: { body: "" },
  });

  // Invalidate both comments and parent post comment_count
  const refreshComments = () => {
    queryClient.invalidateQueries({ queryKey: ["comments", postId] });
    queryClient.invalidateQueries({ queryKey: ["post", postId] });
    queryClient.invalidateQueries({ queryKey: ["posts"] });
  };

  // Top-level comment mutation
  const commentMutation = useMutation({
    mutationFn: (values: CreateCommentFormValues) => createComment(postId, values.body),
    onSuccess: () => {
      reset();
      setModerationError(null);
      refreshComments();
      toast.success("Comment posted.");
    },
    onError: (err) => {
      if (err instanceof ApiError && (err.code === "MODERATION_BLOCKED" || err.status === 400)) {
        setModerationError(err.message);
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not post comment.");
    },
  });

  // Comment deletion mutation
  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => deleteComment(commentId),
    onSuccess: () => {
      refreshComments();
      toast.success("Comment deleted.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Delete failed."),
  });

  const isAdmin = currentUser?.role === "admin";
  const topLevelCount = data?.items.length ?? 0;
  const replyCount = Math.max(0, (data?.total ?? 0) - topLevelCount);

  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <h2 className="text-base font-bold text-[#111827]">
        Comments{" "}
        <span className="text-sm font-normal text-[#6B7280]">
          ({topLevelCount} {topLevelCount === 1 ? "thread" : "threads"} · {replyCount}{" "}
          {replyCount === 1 ? "reply" : "replies"})
        </span>
      </h2>

      {/* Top-level comment composer */}
      <form
        onSubmit={handleSubmit((vals) => {
          setModerationError(null);
          commentMutation.mutate(vals);
        })}
        noValidate
        className="mt-4 space-y-2.5"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#2563EB]">
            {getInitials(currentUser?.full_name || "CB")}
          </span>
          <input
            type="text"
            placeholder="Write a helpful comment..."
            aria-label="Write a comment"
            {...register("body")}
            className={`h-10 flex-1 rounded-lg border bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 ${
              moderationError
                ? "border-red-300 focus:border-[#DC2626] focus:ring-red-200"
                : "border-[#E5E7EB] focus:border-[#2563EB] focus:ring-[#2563EB]/20"
            }`}
          />
          <button
            type="submit"
            disabled={commentMutation.isPending}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {commentMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Post Comment</span>
          </button>
        </div>

        {errors.body && (
          <p role="alert" className="ml-11 text-xs text-[#DC2626]">
            {errors.body.message}
          </p>
        )}

        {moderationError && (
          <div
            role="alert"
            className="ml-11 flex items-center gap-2 rounded-lg border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{moderationError}</span>
          </div>
        )}
      </form>

      {/* Comment list */}
      <div className="mt-5 divide-y divide-[#E5E7EB]">
        {isLoading ? (
          <div className="py-6 text-center text-xs text-[#6B7280]">Loading comments...</div>
        ) : data && data.items.length > 0 ? (
          data.items.map((comment) => (
            <div key={comment.id} className="py-4 first:pt-2 last:pb-0">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#2563EB]">
                  {getInitials(comment.author?.full_name || "CM")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {comment.author ? (
                        <Link
                          href={`/users/${comment.author.id}`}
                          className="text-sm font-semibold text-[#111827] hover:text-[#2563EB] hover:underline"
                        >
                          {comment.author.full_name}
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-[#111827]">Campus Member</span>
                      )}
                      {comment.author?.department && (
                        <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                          {comment.author.department}
                        </span>
                      )}
                      <span className="text-xs text-[#6B7280]">
                        · {formatRelativeTime(comment.created_at)}
                      </span>
                    </div>

                    {(comment.is_owner || isAdmin) && (
                      <button
                        type="button"
                        aria-label="Delete comment"
                        onClick={() => deleteMutation.mutate(comment.id)}
                        className="rounded p-1 text-[#9CA3AF] hover:bg-red-50 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <p className="mt-1 whitespace-pre-line text-sm text-[#374151]">{comment.body}</p>

                  <button
                    type="button"
                    onClick={() =>
                      setReplyingToId((prev) => (prev === comment.id ? null : comment.id))
                    }
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#2563EB]"
                  >
                    <CornerDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reply</span>
                  </button>
                </div>
              </div>

              {/* 1-level nested replies */}
              {comment.replies.length > 0 && (
                <div className="mt-3 ml-5 space-y-2.5 border-l-2 border-[#E5E7EB] pl-4">
                  {comment.replies.map((reply) => (
                    <div
                      key={reply.id}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-[10px] font-bold text-[#16A34A]">
                            {getInitials(reply.author?.full_name || "CM")}
                          </span>
                          {reply.author ? (
                            <Link
                              href={`/users/${reply.author.id}`}
                              className="text-xs font-semibold text-[#111827] hover:text-[#2563EB] hover:underline"
                            >
                              {reply.author.full_name}
                            </Link>
                          ) : (
                            <span className="text-xs font-semibold text-[#111827]">
                              Campus Member
                            </span>
                          )}
                          <span className="text-xs text-[#6B7280]">
                            {formatRelativeTime(reply.created_at)}
                          </span>
                        </div>

                        {(reply.is_owner || isAdmin) && (
                          <button
                            type="button"
                            aria-label="Delete reply"
                            onClick={() => deleteMutation.mutate(reply.id)}
                            className="rounded p-1 text-[#9CA3AF] hover:bg-red-50 hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#374151]">
                        {reply.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Inline 1-level reply composer */}
              {replyingToId === comment.id && (
                <ReplyComposer
                  postId={postId}
                  parentId={comment.id}
                  onCancel={() => setReplyingToId(null)}
                  onSuccess={() => {
                    setReplyingToId(null);
                    refreshComments();
                    toast.success("Reply posted.");
                  }}
                />
              )}
            </div>
          ))
        ) : (
          <p className="py-6 text-center text-xs text-[#6B7280]">
            No comments yet. Be the first to respond!
          </p>
        )}
      </div>
    </section>
  );
}
