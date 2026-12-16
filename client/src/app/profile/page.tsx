/**
 * Personal Profile Page Route (/profile) for CampusBoard.
 *
 * Renders the authenticated student's profile with Edit Profile & avatar upload.
 */

import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/ProfileView";

// Page metadata for /profile
export const metadata: Metadata = {
  title: "My Profile — CampusBoard",
  description: "Manage your CampusBoard profile, avatar, posts, and comments.",
};

// Server Component entry for /profile
export default function MyProfilePage() {
  return <ProfileView mode="me" />;
}
