/**
 * Next.js Edge Middleware Entrypoint for CampusBoard.
 *
 * Delegates session refresh and route-level authentication redirects to the
 * Supabase SSR middleware helper while excluding static assets and images.
 */

import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Execute Supabase session refresh and route guards on matching requests
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

// Match all application routes except Next.js static files and common image assets
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
