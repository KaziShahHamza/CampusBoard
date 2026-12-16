/**
 * Browser Supabase Client Factory for CampusBoard.
 *
 * Creates a singleton browser-side @supabase/ssr client for authentication,
 * Google OAuth redirects, session token retrieval, and avatar storage uploads.
 */

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/env";

// Cached browser Supabase client instance
let browserClient: SupabaseClient | null = null;

// Return a memoized browser Supabase client configured from public env vars
export function createClient(): SupabaseClient {
  if (!browserClient) {
    browserClient = createBrowserClient(getSupabaseUrl(), getSupabaseAnonKey());
  }
  return browserClient;
}
