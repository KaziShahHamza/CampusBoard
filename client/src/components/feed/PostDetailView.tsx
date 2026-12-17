/**
 * Single Post Detail Client View (/posts/[id]) for CampusBoard.
 *
 * Displays the full PostCard with voting, solved/pinned toggles, author/admin
 * delete, back navigation, and the 1-level nested CommentThread.
 */

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CommentThread } from "@/components/feed/CommentThread";
import { PostCard } from "@/components/feed/PostCard";
import { GroupShell } from "@/components/shell/GroupShell";
import { getMyProfile } from "@/lib/api-client";
import {
  deletePost,
  fetchPostById,
  togglePostPinned,
  togglePostSolved,
  voteOnPost,
} from "@/lib/api-community";
import { applyOptimisticVoteToPost } from "@/lib/optimistic-vote";
import type { PostItem } from "@/types/api";

// Props accepted by the PostDetailView component
interface PostDetailViewProps {
  postId: string;
}

// Centered single post detail layout matching docs/designs/07-post-detail-desktop.png
export function PostDetailView({ postId }: PostDetailViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
  });

  const {
    data: post,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["post", postId],
    queryFn: () => fetchPostById(postId),
  });

  // Invalidate post detail and feed caches after mutations
  const refreshPost = () => {
    queryClient.invalidateQueries({ queryKey: ["post", postId] });
    queryClient.invalidateQueries({ queryKey: ["posts"] });
  };

  const voteMutation = useMutation({
    mutationFn: ({ id, value }: { id: string; value: -1 | 0 | 1 }) => voteOnPost(id, value),
    onMutate: async ({ value }) => {
      await queryClient.cancelQueries({ queryKey: ["post", postId] });
      const previous = queryClient.getQueryData<PostItem>(["post", postId]);
      if (previous) {
        queryClient.setQueryData<PostItem>(
          ["post", postId],
          applyOptimisticVoteToPost(previous, value)
        );
      }
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["post", postId], ctx.previous);
      toast.error(err instanceof Error ? err.message : "Vote failed.");
    },
    onSettled: refreshPost,
  });

  const solveMutation = useMutation({
    mutationFn: (id: string) => togglePostSolved(id),
    onSuccess: (updated) => {
      refreshPost();
      toast.success(updated.is_solved ? "Marked as Solved." : "Marked as Open.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Action failed."),
  });

  const pinMutation = useMutation({
    mutationFn: (id: string) => togglePostPinned(id),
    onSuccess: (updated) => {
      refreshPost();
      toast.success(updated.is_pinned ? "Post pinned." : "Post unpinned.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Pin failed."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast.success("Post deleted.");
      router.push(post?.board_type === "complaint" ? "/complaints" : "/");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Delete failed."),
  });

  const backHref = post?.board_type === "complaint" ? "/complaints" : "/";
  const backLabel = post?.board_type === "complaint" ? "Back to Complain Board" : "Back to Feed";

  return (
    <GroupShell showGroupHeader={false} showSidebars={false}>
      <div className="space-y-4">
        <Link
          href={backHref}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#111827] shadow-xs transition hover:bg-gray-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>

        {isLoading ? (
          <div className="h-56 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
        ) : isError || !post ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-[#DC2626]">
            Post not found or unavailable.
          </div>
        ) : (
          <>
            <PostCard
              post={post}
              isAdmin={profile?.role === "admin"}
              isDetailView
              onVote={(id, value) => voteMutation.mutate({ id, value })}
              onToggleSolved={(id) => solveMutation.mutate(id)}
              onTogglePinned={(id) => pinMutation.mutate(id)}
              onDelete={(id) => deleteMutation.mutate(id)}
            />
            <CommentThread postId={post.id} currentUser={profile ?? null} />
          </>
        )}
      </div>
    </GroupShell>
  );
}
