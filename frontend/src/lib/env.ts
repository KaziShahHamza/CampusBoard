/**
 * Public Environment Configuration Helpers for CampusBoard Frontend.
 *
 * Centralizes access to NEXT_PUBLIC_* environment variables used by the
 * Supabase SSR clients, FastAPI REST client, and Socket.IO client.
 */

// Base REST API URL for the FastAPI backend (without trailing slash)
export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");
}

// Base Socket.IO server URL (without trailing slash)
export function getSocketBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SOCKET_URL || getApiBaseUrl()).replace(/\/+$/, "");
}

// Supabase project URL for authentication and avatar storage
export function getSupabaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
}

// Supabase public anonymous API key for client/SSR auth flows
export function getSupabaseAnonKey(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
}
