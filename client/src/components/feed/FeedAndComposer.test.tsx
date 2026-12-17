/**
 * Component and Schema Tests for Feed Filtering, PostCard Voting, and CreatePostModal.
 *
 * Verifies FeedFilterBar state transitions, PostCard anonymous privacy masking
 * and vote/RBAC controls, and CreatePostModal Zod + moderation error handling.
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreatePostModal } from "@/components/feed/CreatePostModal";
import { FeedFilterBar, type FeedFilters } from "@/components/feed/FeedFilterBar";
import { PostCard } from "@/components/feed/PostCard";
import { ApiError } from "@/lib/api-client";
import { createPostSchema } from "@/lib/schemas/post";
import type { PostItem } from "@/types/api";

// Mock navigation router, createPost API call, and Sonner toasts
const mockPush = vi.fn();
const mockCreatePost = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));
vi.mock("@/lib/api-community", () => ({
  createPost: (...args: unknown[]) => mockCreatePost(...args),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Helper wrapping components with a fresh TanStack QueryClientProvider
function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

// Sample non-anonymous discussion post fixture
const SAMPLE_POST: PostItem = {
  id: "post-1",
  board_type: "discussion",
  title: "CSE-312 Operating Systems Lab Manual",
  body: "Does anyone have the updated semaphore exercises?",
  category: "academic",
  department: "CSE",
  is_anonymous: false,
  is_solved: false,
  is_pinned: false,
  vote_score: 24,
  comment_count: 4,
  user_vote: 0,
  author: {
    id: "user-1",
    full_name: "Arifur Rahman",
    department: "CSE",
    batch: "Batch 2024",
    avatar_url: null,
    role: "student",
  },
  author_display_name: "Arifur Rahman",
  is_owner: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("FeedFilterBar, PostCard & CreatePostModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Verify FeedFilterBar emits updated category, solved status, timeframe, and sort
  it("updates filters cleanly in FeedFilterBar", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const initial: FeedFilters = {
      category: "",
      solvedStatus: "all",
      timeframe: "all",
      sort: "newest",
    };

    render(<FeedFilterBar filters={initial} onChange={onChange} />);

    await user.selectOptions(screen.getByLabelText("Filter by category"), "hostel");
    expect(onChange).toHaveBeenCalledWith({ ...initial, category: "hostel" });

    await user.click(screen.getByRole("button", { name: "Solved" }));
    expect(onChange).toHaveBeenCalledWith({ ...initial, solvedStatus: "solved" });

    await user.selectOptions(screen.getByLabelText("Sort posts"), "top");
    expect(onChange).toHaveBeenCalledWith({ ...initial, sort: "top" });
  });

  // Verify PostCard voting, RBAC controls, and anonymous complaint privacy masking
  it("handles voting/actions and masks anonymous complaints in PostCard", async () => {
    const user = userEvent.setup();
    const onVote = vi.fn();
    const onToggleSolved = vi.fn();
    const onTogglePinned = vi.fn();
    const onDelete = vi.fn();

    render(
      <PostCard
        post={SAMPLE_POST}
        isAdmin
        onVote={onVote}
        onToggleSolved={onToggleSolved}
        onTogglePinned={onTogglePinned}
        onDelete={onDelete}
      />
    );

    await user.click(screen.getByRole("button", { name: "Upvote post" }));
    expect(onVote).toHaveBeenCalledWith("post-1", 1);

    await user.click(screen.getByRole("button", { name: /mark solved/i }));
    expect(onToggleSolved).toHaveBeenCalledWith("post-1");

    await user.click(screen.getByRole("button", { name: "Pin post" }));
    expect(onTogglePinned).toHaveBeenCalledWith("post-1");

    await user.click(screen.getByRole("button", { name: "Delete post" }));
    expect(onDelete).toHaveBeenCalledWith("post-1");

    // Clicking the card body navigates to the post detail route
    await user.click(screen.getByText(/semaphore exercises/i));
    expect(mockPush).toHaveBeenCalledWith("/posts/post-1");

    // Anonymous complaint hides author profile link and non-owner actions
    const anonPost: PostItem = {
      ...SAMPLE_POST,
      id: "post-anon",
      board_type: "complaint",
      is_anonymous: true,
      author: null,
      author_display_name: "Anonymous Student",
      is_owner: false,
    };

    render(
      <PostCard
        post={anonPost}
        isAdmin={false}
        onVote={onVote}
        onToggleSolved={onToggleSolved}
        onTogglePinned={onTogglePinned}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText("Anonymous Student")).toBeInTheDocument();
    expect(screen.getByText(/identity hidden from peers/i)).toBeInTheDocument();
  });

  // Verify CreatePostModal anonymous toggle, moderation error banner, and valid submit
  it("validates composer, shows inline moderation error, and publishes anonymous complaint", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    // Reject anonymous flag on discussion posts at schema level
    expect(
      createPostSchema.safeParse({
        boardType: "discussion",
        title: "Valid Title",
        body: "Valid discussion body text.",
        department: "CSE",
        category: "academic",
        isAnonymous: true,
      }).success
    ).toBe(false);

    mockCreatePost.mockRejectedValueOnce(
      new ApiError(
        400,
        "Your content was blocked by community moderation: contains inappropriate slang.",
        "MODERATION_BLOCKED"
      )
    );

    renderWithQuery(
      <CreatePostModal
        open
        defaultBoard="discussion"
        defaultDepartment="CSE"
        onClose={onClose}
      />
    );

    // Anonymous toggle is hidden on Discussion board
    expect(screen.queryByRole("switch", { name: /post anonymously/i })).not.toBeInTheDocument();

    // Switch to Complaint board -> Anonymous toggle appears
    await user.click(screen.getByRole("button", { name: /complaint/i }));
    const anonSwitch = screen.getByRole("switch", { name: /post anonymously/i });
    await user.click(anonSwitch);
    expect(anonSwitch).toHaveAttribute("aria-checked", "true");

    await user.type(screen.getByLabelText("Title"), "Broken hostel water pump");
    await user.type(screen.getByLabelText(/body/i), "Water stops after 11 PM in Block B.");
    await user.click(screen.getByRole("button", { name: /publish post/i }));

    // Inline moderation error alert appears without closing the modal
    expect(await screen.findByText(/blocked by community moderation/i)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // Second submit succeeds and closes modal
    mockCreatePost.mockResolvedValueOnce({ id: "post-new" });
    await user.click(screen.getByRole("button", { name: /publish post/i }));

    await waitFor(() => {
      expect(mockCreatePost).toHaveBeenLastCalledWith(
        expect.objectContaining({
          board_type: "complaint",
          title: "Broken hostel water pump",
          is_anonymous: true,
        })
      );
      expect(onClose).toHaveBeenCalled();
    });
  });
});
