/**
 * Main Discussion Feed Page (/) for CampusBoard.
 *
 * Renders the CampusBoard Facebook Group shell and paginated Discussion Feed.
 */

import { CommunityFeedView } from "@/components/feed/CommunityFeedView";

// Root authenticated Discussion Feed route
export default function HomePage() {
  return <CommunityFeedView mode="feed" />;
}
