/**
 * Login Page Route (/login) for CampusBoard.
 *
 * Composes the AuthSplitShell with LoginForm following
 * docs/designs/01-login-desktop.png and 01-login-mobile.png.
 */

import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { LoginForm } from "@/components/auth/LoginForm";

// Page metadata for /login
export const metadata: Metadata = {
  title: "Sign In — CampusBoard",
  description: "Sign in to your CampusBoard university community account.",
};

// Props receiving optional ?next= query param for post-login redirect
interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

// Server Component rendering the CampusBoard login page
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <AuthSplitShell
      heroTitle="Your University Community, All in One Place"
      heroSubtitle="Stay connected with classmates across CSE, EEE, and BBA. Discuss coursework, report campus issues, and never miss an event."
      showMobileFeatures
    >
      <LoginForm nextPath={params.next} />
    </AuthSplitShell>
  );
}
