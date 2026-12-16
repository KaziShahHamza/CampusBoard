/**
 * Public Student Profile Dynamic Route (/users/[id]) for CampusBoard.
 *
 * Renders a read-only view of any student's public profile, non-anonymous posts,
 * and recent comments.
 */

import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/ProfileView";

// Page metadata for /users/[id]
export const metadata: Metadata = {
  title: "Student Profile — CampusBoard",
  description: "View a campus student's public profile, posts, and comments.",
};

// Props receiving dynamic [id] user UUID segment
interface PublicProfilePageProps {
  params: Promise<{ id: string }>;
}

// Server Component entry for /users/[id]
export default async function PublicProfilePage({ params }: PublicProfilePageProps) {
  const { id } = await params;
  return <ProfileView mode="public" userId={id} />;
}
