/**
 * Community Feed and Complain Board View Component for CampusBoard.
 *
 * Powers both the Main Discussion Feed (/) and the Complain Board (/complaints)
 * with TanStack Query pagination, filtering, voting, solve/pin/delete mutations,
 * and composer launch triggers.
 */

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ChevronLeft, ChevronRight, PenSquare, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getInitials } from "@/components/auth/AvatarPicker";
import { CreatePostModal } from "@/components/feed/CreatePostModal";
import { FeedFilterBar, type FeedFilters } from "@/components/feed/FeedFilterBar";
import { PostCard } from "@/components/feed/PostCard";
import { GroupShell } from "@/components/shell/GroupShell";
import { getMyProfile } from "@/lib/api-client";
import {
  deletePost,
  fetchPosts,
  togglePostPinned,
  togglePostSolved,
  voteOnPost,
} from "@/lib/api-community";
import { applyOptimisticVoteToPage } from "@/lib/optimistic-vote";
import type { PaginatedPosts } from "@/types/api";
import type { BoardType } from "@/types/api";

// Props configuring whether the view renders the full Discussion Feed or Complain Board
interface CommunityFeedViewProps {
  mode: "feed" | "complaints";
  renderCreateModal?: (props: {
    open: boolean;
    defaultBoard: BoardType;
    defaultDepartment: string;
    onClose: () => void;
  }) => React.ReactNode;
}

// Unified Discussion Feed & Complain Board workspace inside the GroupShell
export function CommunityFeedView({ mode, renderCreateModal }: CommunityFeedViewProps) {
  const queryClient = useQueryClient();
  const isComplaintBoard = mode === "complaints";

  // Search, department, filter, pagination, and composer modal state
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<FeedFilters>({
    category: "",
    solvedStatus: "all",
    timeframe: "all",
    sort: "newest",
  });
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerBoard, setComposerBoard] = useState<BoardType>(
    isComplaintBoard ? "complaint" : "discussion"
  );

  // Load current user's profile for role checks and personalized composer prompt
  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
  });

  // Fetch paginated posts for the current board and active filters
  const queryKey = ["posts", mode, department, search, filters, page];
  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: () =>
      fetchPosts({
        board_type: isComplaintBoard ? "complaint" : undefined,
        department: department || undefined,
        category: filters.category || undefined,
        is_solved:
          filters.solvedStatus === "all" ? undefined : filters.solvedStatus === "solved",
        timeframe: filters.timeframe,
        sort: filters.sort,
        search: search || undefined,
        page,
        limit: 15,
      }),
  });

  // Fetch open complaints count for the tab badge and Complain Board summary strip
  const { data: openComplaints } = useQuery({
    queryKey: ["posts", "complaints-count", "open"],
    queryFn: () => fetchPosts({ board_type: "complaint", is_solved: false, limit: 1 }),
  });
  const { data: solvedComplaints } = useQuery({
    queryKey: ["posts", "complaints-count", "solved"],
    queryFn: () => fetchPosts({ board_type: "complaint", is_solved: true, limit: 1 }),
    enabled: isComplaintBoard,
  });

  // Shared cache invalidator for post mutations
  const refreshPosts = () => {
    queryClient.invalidateQueries({ queryKey: ["posts"] });
  };

  // Optimistic vote mutation for instant 0ms UI feedback with rollback on error
  const voteMutation = useMutation({
    mutationFn: ({ postId, value }: { postId: string; value: -1 | 0 | 1 }) =>
      voteOnPost(postId, value),
    onMutate: async ({ postId, value }) => {
      await queryClient.cancelQueries({ queryKey: ["posts"] });
      const snapshots = queryClient.getQueriesData<PaginatedPosts>({
        queryKey: ["posts"],
      });
      queryClient.setQueriesData<PaginatedPosts>({ queryKey: ["posts"] }, (old) =>
        applyOptimisticVoteToPage(old, postId, value)
      );
      return { snapshots };
    },
    onError: (err, _vars, ctx) => {
      ctx?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(err instanceof Error ? err.message : "Vote failed.");
    },
    onSettled: refreshPosts,
  });

  // Solve toggle mutation
  const solveMutation = useMutation({
    mutationFn: (postId: string) => togglePostSolved(postId),
    onSuccess: (updated) => {
      refreshPosts();
      toast.success(updated.is_solved ? "Marked as Solved." : "Marked as Open.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Action failed."),
  });

  // Admin pin toggle mutation
  const pinMutation = useMutation({
    mutationFn: (postId: string) => togglePostPinned(postId),
    onSuccess: (updated) => {
      refreshPosts();
      toast.success(updated.is_pinned ? "Post pinned to top." : "Post unpinned.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Pin action failed."),
  });

  // Delete post mutation
  const deleteMutation = useMutation({
    mutationFn: (postId: string) => deletePost(postId),
    onSuccess: () => {
      refreshPosts();
      toast.success("Post deleted.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Delete failed."),
  });

  // Open the Create Post Modal pre-selected to Discussion or Complaint
  const openComposer = (board: BoardType) => {
    setComposerBoard(board);
    setComposerOpen(true);
  };

  const firstName = profile?.full_name?.split(" ")[0] || "Student";

  return (
    <GroupShell
      searchValue={search}
      searchPlaceholder={
        isComplaintBoard
          ? "Search complaints, hostels, or departments..."
          : "Search discussions, complaints, or departments..."
      }
      onSearchChange={(val) => {
        setSearch(val);
        setPage(1);
      }}
      selectedDepartment={department}
      onSelectDepartment={(dept) => {
        setDepartment(dept);
        setPage(1);
      }}
      openComplaintsCount={openComplaints?.total}
    >
      <div className="space-y-4">
        {/* Top composer bar (Discussion Feed) or summary strip (Complain Board) */}
        {isComplaintBoard ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-[#FEF2F2] p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-[#DC2626]">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#111827]">
                  <span>{openComplaints?.total ?? 0} Open Complaints</span>
                  <span className="mx-1.5 text-[#9CA3AF]">·</span>
                  <span className="text-[#16A34A]">{solvedComplaints?.total ?? 0} Solved</span>
                </p>
                <p className="mt-0.5 text-xs text-[#4B5563]">
                  Report campus facility, hostel, or IT issues directly to administration.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openComposer("complaint")}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>File a Complaint</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#2563EB]">
                {getInitials(profile?.full_name || "CB")}
              </span>
              <button
                type="button"
                onClick={() => openComposer("discussion")}
                className="h-10 flex-1 rounded-full border border-[#E5E7EB] bg-[#F3F4F6] px-4 text-left text-sm text-[#6B7280] transition hover:bg-gray-200/70"
              >
                What&apos;s on your mind, {firstName}?
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#E5E7EB] pt-3">
              <button
                type="button"
                onClick={() => openComposer("discussion")}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#EFF6FF] text-xs font-semibold text-[#2563EB] transition hover:bg-blue-100"
              >
                <PenSquare className="h-4 w-4" aria-hidden="true" />
                <span>New Discussion</span>
              </button>
              <button
                type="button"
                onClick={() => openComposer("complaint")}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] transition hover:bg-red-100"
              >
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                <span>File Complaint</span>
              </button>
            </div>
          </div>
        )}

        {/* Filters & Sort */}
        <FeedFilterBar
          filters={filters}
          onChange={(next) => {
            setFilters(next);
            setPage(1);
          }}
        />

        {/* Feed body */}
        {isLoading ? (
          <div className="space-y-3" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="cb-shimmer h-9 w-9 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <div className="cb-shimmer h-3.5 w-36 rounded-md" />
                    <div className="cb-shimmer h-2.5 w-24 rounded-md" />
                  </div>
                </div>
                <div className="cb-shimmer h-4 w-3/4 rounded-md" />
                <div className="cb-shimmer h-3 w-full rounded-md" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-[#DC2626]">
            Could not load posts. Please check your connection and try again.
          </div>
        ) : data && data.items.length > 0 ? (
          <div className="space-y-4">
            {data.items.map((post, idx) => (
              <div
                key={post.id}
                className="cb-stagger-item"
                style={{ "--stagger-index": idx } as React.CSSProperties}
              >
                <PostCard
                  post={post}
                  isAdmin={profile?.role === "admin"}
                  onVote={(postId, value) => voteMutation.mutate({ postId, value })}
                  onToggleSolved={(postId) => solveMutation.mutate(postId)}
                  onTogglePinned={(postId) => pinMutation.mutate(postId)}
                  onDelete={(postId) => deleteMutation.mutate(postId)}
                />
              </div>
            ))}

            {/* Pagination controls */}
            {data.total_pages > 1 && (
              <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs font-medium text-[#4B5563]">
                <span>
                  Page {data.page} of {data.total_pages} ({data.total} posts)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={data.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 text-[#111827] hover:bg-gray-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={!data.has_next}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 text-[#111827] hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-10 text-center">
            <p className="text-sm font-semibold text-[#111827]">No posts match these filters</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Try adjusting your filters or start a new conversation with your campus.
            </p>
          </div>
        )}
      </div>

      {renderCreateModal ? (
        renderCreateModal({
          open: composerOpen,
          defaultBoard: composerBoard,
          defaultDepartment: profile?.department || "CSE",
          onClose: () => setComposerOpen(false),
        })
      ) : (
        <CreatePostModal
          open={composerOpen}
          defaultBoard={composerBoard}
          defaultDepartment={profile?.department || "CSE"}
          onClose={() => setComposerOpen(false)}
        />
      )}
    </GroupShell>
  );
}
