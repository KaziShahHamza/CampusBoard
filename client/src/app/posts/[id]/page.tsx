/**
 * Single Post Detail Dynamic Page Route (/posts/[id]) for CampusBoard.
 *
 * Extracts the route parameter and renders the client PostDetailView.
 */

import type { Metadata } from "next";
import { PostDetailView } from "@/components/feed/PostDetailView";

// Page metadata for post detail pages
export const metadata: Metadata = {
  title: "Post Details — CampusBoard",
  description: "View full campus discussion or complaint details and nested comments.",
};

// Props receiving dynamic [id] route segment
interface PostDetailPageProps {
  params: Promise<{ id: string }>;
}

// Server Component entry for /posts/[id]
export default async function PostDetailPage({ params }: PostDetailPageProps) {
  const { id } = await params;
  return <PostDetailView postId={id} />;
}
