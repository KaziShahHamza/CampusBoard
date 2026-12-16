/**
 * Temporary Home Page Placeholder for CampusBoard.
 *
 * Serves as the authenticated root route until Phase 6 replaces it with the
 * full Facebook Group shell, Discussion Feed, and Complain Board.
 */

import Link from "next/link";
import { GraduationCap } from "lucide-react";

// Root landing placeholder linking to Phase 5 auth and onboarding flows
export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F3F4F6] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#2563EB] text-white">
          <GraduationCap className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[#111827]">CampusBoard</h1>
        <p className="mt-2 text-sm text-[#4B5563]">
          Your University Community, All in One Place.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#2563EB] px-5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-5 text-sm font-medium text-[#111827] transition hover:bg-gray-50"
          >
            Register
          </Link>
        </div>
      </div>
    </main>
  );
}
