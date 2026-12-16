/**
 * Create Post Modal Component for CampusBoard.
 *
 * Implements the text-only post composer matching docs/designs/06-create-post-modal-desktop.png
 * with Discussion/Complaint board switching, React Hook Form + Zod validation,
 * complaint-only Anonymous toggle, and inline AI/slang moderation error banners.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ChevronDown, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  AnonymousToggle,
  BoardTypeSelector,
  ModerationNotice,
} from "@/components/feed/PostComposerControls";
import { ApiError } from "@/lib/api-client";
import { createPost } from "@/lib/api-community";
import { CATEGORY_LABELS, POST_CATEGORIES } from "@/lib/format-time";
import { CAMPUS_DEPARTMENTS } from "@/lib/schemas/auth";
import { createPostSchema, type CreatePostFormValues } from "@/lib/schemas/post";
import type { BoardType } from "@/types/api";

// Props controlling modal visibility and pre-selected board/department defaults
interface CreatePostModalProps {
  open: boolean;
  defaultBoard: BoardType;
  defaultDepartment: string;
  onClose: () => void;
}

// Accessible modal dialog for creating moderated Discussion or Complaint posts
export function CreatePostModal({
  open,
  defaultBoard,
  defaultDepartment,
  onClose,
}: CreatePostModalProps) {
  const queryClient = useQueryClient();
  // Inline moderation rejection banner message returned by FastAPI
  const [moderationError, setModerationError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreatePostFormValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues: {
      boardType: defaultBoard,
      title: "",
      body: "",
      department: defaultDepartment || "CSE",
      category: defaultBoard === "complaint" ? "hostel" : "academic",
      isAnonymous: false,
    },
  });

  // Reset form defaults whenever the modal opens with a new target board
  useEffect(() => {
    if (!open) return;
    setModerationError(null);
    reset({
      boardType: defaultBoard,
      title: "",
      body: "",
      department: defaultDepartment || "CSE",
      category: defaultBoard === "complaint" ? "hostel" : "academic",
      isAnonymous: false,
    });
  }, [open, defaultBoard, defaultDepartment, reset]);

  // Close modal on Escape key press
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const boardType = watch("boardType");
  const isAnonymous = watch("isAnonymous");
  const bodyText = watch("body") || "";

  // Submit new post to POST /api/v1/posts and handle moderation errors inline
  const createMutation = useMutation({
    mutationFn: (values: CreatePostFormValues) =>
      createPost({
        board_type: values.boardType,
        title: values.title,
        body: values.body,
        department: values.department,
        category: values.category,
        is_anonymous: values.boardType === "complaint" ? values.isAnonymous : false,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast.success(
        boardType === "complaint" ? "Complaint published." : "Discussion published."
      );
      setModerationError(null);
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && (err.code === "MODERATION_BLOCKED" || err.status === 400)) {
        setModerationError(err.message);
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not publish post.");
    },
  });

  if (!open) return null;

  const isComplaint = boardType === "complaint";

  // Switch between Discussion and Complaint boards while resetting anonymity
  const handleSelectBoard = (nextBoard: BoardType) => {
    setValue("boardType", nextBoard, { shouldValidate: true });
    if (nextBoard === "discussion") {
      setValue("isAnonymous", false, { shouldValidate: true });
    }
  };

  return (
    <div
      className="cb-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-modal-title"
      onClick={onClose}
    >
      <div
        className="cb-modal-enter w-full max-w-[540px] rounded-xl border border-[#E5E7EB] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <h2 id="create-post-modal-title" className="text-lg font-bold text-[#111827]">
            Create Post
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#4B5563] hover:bg-gray-200 hover:text-[#111827]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) => {
            setModerationError(null);
            createMutation.mutate(values);
          })}
          noValidate
          className="space-y-4 px-6 py-5"
        >
          <BoardTypeSelector boardType={boardType} onSelect={handleSelectBoard} />

          {/* Inline AI/Slang Moderation Error Banner */}
          {moderationError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-[#FEF2F2] p-3 text-xs font-medium text-[#DC2626]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{moderationError}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label htmlFor="post-title" className="block text-xs font-semibold text-[#111827]">
              Title
            </label>
            <input
              id="post-title"
              type="text"
              placeholder={
                isComplaint
                  ? "Summarize your complaint in one clear line..."
                  : "Ask a question or start a campus discussion..."
              }
              aria-invalid={Boolean(errors.title)}
              {...register("title")}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Body */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="post-body" className="block text-xs font-semibold text-[#111827]">
                Body <span className="font-normal text-[#6B7280]">(text-only post)</span>
              </label>
              <span className="text-xs text-[#6B7280]">{bodyText.length} / 5000</span>
            </div>
            <textarea
              id="post-body"
              rows={4}
              placeholder={
                isComplaint
                  ? "Describe the location, building/room number, and how long the issue has been happening..."
                  : "Share details, context, or course notes with your classmates..."
              }
              aria-invalid={Boolean(errors.body)}
              {...register("body")}
              className={`mt-1.5 w-full resize-none rounded-lg border bg-white p-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 ${
                moderationError
                  ? "border-red-300 focus:border-[#DC2626] focus:ring-red-200"
                  : "border-[#E5E7EB] focus:border-[#2563EB] focus:ring-[#2563EB]/20"
              }`}
            />
            {errors.body && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.body.message}
              </p>
            )}
          </div>

          {/* Department & Category */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="post-department"
                className="block text-xs font-semibold text-[#111827]"
              >
                Department
              </label>
              <div className="relative mt-1.5">
                <select
                  id="post-department"
                  {...register("department")}
                  className="h-10 w-full appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
                >
                  {CAMPUS_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label htmlFor="post-category" className="block text-xs font-semibold text-[#111827]">
                Category
              </label>
              <div className="relative mt-1.5">
                <select
                  id="post-category"
                  {...register("category")}
                  className="h-10 w-full appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
                >
                  {POST_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {isComplaint && (
            <AnonymousToggle
              checked={isAnonymous}
              onToggle={() => setValue("isAnonymous", !isAnonymous, { shouldValidate: true })}
            />
          )}

          <ModerationNotice />

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E7EB] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white transition disabled:opacity-60 ${
                isComplaint
                  ? "bg-[#DC2626] hover:bg-red-700"
                  : "bg-[#2563EB] hover:bg-blue-700"
              }`}
            >
              {createMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{createMutation.isPending ? "Publishing..." : "Publish Post"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
