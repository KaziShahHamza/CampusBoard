/**
 * Inline 1-Level Reply Composer for CampusBoard Comments.
 *
 * Renders beneath a top-level comment with React Hook Form + Zod validation
 * and inline AI/slang moderation error handling.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { createComment } from "@/lib/api-community";
import { createCommentSchema, type CreateCommentFormValues } from "@/lib/schemas/post";

// Props accepted by the inline ReplyComposer
interface ReplyComposerProps {
  postId: string;
  parentId: string;
  onCancel: () => void;
  onSuccess: () => void;
}

// Inline 1-level reply form rendered beneath a selected top-level comment
export function ReplyComposer({ postId, parentId, onCancel, onSuccess }: ReplyComposerProps) {
  // Inline moderation error returned when reply text is flagged
  const [replyModError, setReplyModError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateCommentFormValues>({
    resolver: zodResolver(createCommentSchema),
    defaultValues: { body: "" },
  });

  // Submit 1-level reply to POST /api/v1/posts/{postId}/comments
  const replyMutation = useMutation({
    mutationFn: (values: CreateCommentFormValues) => createComment(postId, values.body, parentId),
    onSuccess: () => {
      reset();
      setReplyModError(null);
      onSuccess();
    },
    onError: (err) => {
      if (err instanceof ApiError && (err.code === "MODERATION_BLOCKED" || err.status === 400)) {
        setReplyModError(err.message);
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not post reply.");
    },
  });

  return (
    <form
      onSubmit={handleSubmit((vals) => {
        setReplyModError(null);
        replyMutation.mutate(vals);
      })}
      noValidate
      className="mt-2.5 ml-10 space-y-2"
    >
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Write a reply..."
          aria-label="Reply text"
          {...register("body")}
          className="h-9 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
        />
        <button
          type="submit"
          disabled={replyMutation.isPending}
          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {replyMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Reply
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-9 rounded-lg border border-[#E5E7EB] px-2.5 text-xs text-[#4B5563] hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>
      {errors.body && (
        <p role="alert" className="text-xs text-[#DC2626]">
          {errors.body.message}
        </p>
      )}
      {replyModError && (
        <p
          role="alert"
          className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-[#FEF2F2] px-2.5 py-1.5 text-xs text-[#DC2626]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{replyModError}</span>
        </p>
      )}
    </form>
  );
}
