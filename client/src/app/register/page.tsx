/**
 * Register Page Route (/register) for CampusBoard.
 *
 * Composes the AuthSplitShell with RegisterForm following
 * docs/designs/02-register-desktop.png and 02-register-mobile.png.
 */

import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

// Page metadata for /register
export const metadata: Metadata = {
  title: "Register — CampusBoard",
  description: "Create your CampusBoard student profile to join the university community.",
};

// Server Component rendering the CampusBoard registration page
export default function RegisterPage() {
  return (
    <AuthSplitShell
      heroTitle="Join Your University Community Today"
      heroSubtitle="Create your verified student profile in seconds. Connect with peers across CSE, EEE, and BBA departments."
    >
      <RegisterForm />
    </AuthSplitShell>
  );
}
