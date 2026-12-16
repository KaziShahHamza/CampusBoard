/**
 * First-Login Onboarding Page Route (/onboarding) for CampusBoard.
 *
 * Renders the centered CampusBoard header, elevated onboarding card, and
 * footer matching docs/designs/03-onboarding-desktop.png and mobile PNG.
 */

import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import { OnboardingForm } from "@/components/auth/OnboardingForm";

// Page metadata for /onboarding
export const metadata: Metadata = {
  title: "Complete Your Profile — CampusBoard",
  description: "Finish setting up your student profile before entering CampusBoard.",
};

// Server Component rendering the CampusBoard first-login onboarding page
export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F3F4F6] px-4 py-10">
      {/* Centered brand mark above card */}
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-xs">
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="text-xl font-bold tracking-tight text-[#111827]">CampusBoard</span>
      </div>

      {/* Onboarding card */}
      <section className="w-full max-w-[560px] rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-8">
        <OnboardingForm />
      </section>

      {/* Footer */}
      <p className="mt-8 text-center text-xs text-[#6B7280]">
        © 2026 CampusBoard · Verified University Network
      </p>
    </main>
  );
}
