/**
 * Supabase OAuth Callback Route Handler for CampusBoard.
 *
 * Exchanges the OAuth authorization code (e.g., from Google login) for a
 * Supabase session cookie and redirects to a validated relative destination.
 */

import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Sanitize a post-login redirect path so open redirects are impossible
function getSafeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/onboarding";
  }
  return rawNext;
}

// Handle GET /auth/callback?code=... from Supabase OAuth providers
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = getSafeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth_callback_failed`);
}
