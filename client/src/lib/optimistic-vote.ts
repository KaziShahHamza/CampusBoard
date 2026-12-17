/**
 * Optimistic Vote Cache Helpers for CampusBoard TanStack Query Feeds.
 *
 * Updates post vote_score and user_vote immediately in the client cache so
 * upvote/downvote interactions feel instantaneous regardless of DB latency.
 */

import type { PaginatedPosts, PostItem } from "@/types/api";

// Compute the updated PostItem after applying a new vote value (-1 | 0 | 1)
export function applyOptimisticVoteToPost(post: PostItem, nextVote: -1 | 0 | 1): PostItem {
  const delta = nextVote - post.user_vote;
  return {
    ...post,
    user_vote: nextVote,
    vote_score: post.vote_score + delta,
  };
}

// Compute an updated paginated post list with an optimistic vote applied
export function applyOptimisticVoteToPage(
  page: PaginatedPosts | undefined,
  postId: string,
  nextVote: -1 | 0 | 1
): PaginatedPosts | undefined {
  if (!page) return page;
  return {
    ...page,
    items: page.items.map((item) =>
      item.id === postId ? applyOptimisticVoteToPost(item, nextVote) : item
    ),
  };
}
