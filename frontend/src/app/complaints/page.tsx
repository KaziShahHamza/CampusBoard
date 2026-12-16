/**
 * Complain Board Page (/complaints) for CampusBoard.
 *
 * Renders the dedicated Complain Board view with open/solved status summary,
 * anonymous complaint masking, and complaint filters.
 */

import type { Metadata } from "next";
import { CommunityFeedView } from "@/components/feed/CommunityFeedView";

// Page metadata for /complaints
export const metadata: Metadata = {
  title: "Complain Board — CampusBoard",
  description: "Report and track campus facility, hostel, transport, and IT issues.",
};

// Complain Board route
export default function ComplaintsPage() {
  return <CommunityFeedView mode="complaints" />;
}
