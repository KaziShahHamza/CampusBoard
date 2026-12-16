/**
 * Typed FastAPI REST Client and Avatar Upload Helpers for CampusBoard.
 *
 * Automatically attaches Supabase Bearer access tokens to API requests,
 * parses structured moderation/validation errors, and validates avatar uploads
 * against the 2 MB / JPEG-PNG-WEBP storage policy.
 */

import { getApiBaseUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import type { ApiErrorBody, Profile, ProfileUpdatePayload } from "@/types/api";

// Allowed avatar image MIME types matching Supabase Storage policy
export const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

// Maximum avatar file size in bytes (2 MB)
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

// Structured error thrown when a FastAPI request fails
export class ApiError extends Error {
  status: number;
  code: string | null;

  constructor(status: number, message: string, code: string | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

// Extract a human-readable message and error code from a FastAPI error body
function parseApiError(body: ApiErrorBody | null, fallbackStatus: number): {
  message: string;
  code: string | null;
} {
  if (!body) {
    return { message: `Request failed with status ${fallbackStatus}.`, code: null };
  }
  if (typeof body.detail === "string") {
    return { message: body.detail, code: body.code ?? null };
  }
  if (body.detail && typeof body.detail === "object") {
    return {
      message: body.detail.detail || `Request failed with status ${fallbackStatus}.`,
      code: body.detail.code ?? body.code ?? null,
    };
  }
  return { message: `Request failed with status ${fallbackStatus}.`, code: body.code ?? null };
}

// Retrieve the current Supabase JWT access token for authenticated API calls
async function getAccessToken(): Promise<string | null> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

// Execute a typed JSON request against the FastAPI /api/v1 backend
export async function apiRequest<T>(
  path: string,
  options: Omit<RequestInit, "body"> & { body?: unknown } = {}
): Promise<T> {
  const token = await getAccessToken();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${getApiBaseUrl()}/api/v1${normalizedPath}`, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const rawBody = (await response.json().catch(() => null)) as ApiErrorBody | T | null;
  if (!response.ok) {
    const parsed = parseApiError(rawBody as ApiErrorBody | null, response.status);
    throw new ApiError(response.status, parsed.message, parsed.code);
  }

  return rawBody as T;
}

// Fetch (or auto-provision) the authenticated student's profile
export async function getMyProfile(): Promise<Profile> {
  return apiRequest<Profile>("/profiles/me", { method: "GET" });
}

// Update the authenticated student's profile and onboarding completion state
export async function updateMyProfile(payload: ProfileUpdatePayload): Promise<Profile> {
  return apiRequest<Profile>("/profiles/me", {
    method: "PATCH",
    body: payload,
  });
}

// Validate an avatar image file before uploading to Supabase Storage
export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_TYPES)[number])) {
    return "Avatar must be a JPG, PNG, or WEBP image.";
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return "Avatar image must be 2 MB or smaller.";
  }
  return null;
}

// Upload a validated avatar image to the user's Supabase Storage avatars folder
export async function uploadAvatarFile(userId: string, file: File): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const storagePath = `${userId}/avatar.${extension}`;
  const supabase = createClient();

  const { error } = await supabase.storage
    .from("avatars")
    .upload(storagePath, file, { upsert: true, contentType: file.type });

  if (error) {
    throw new Error(error.message || "Failed to upload avatar image.");
  }

  const { data } = supabase.storage.from("avatars").getPublicUrl(storagePath);
  return `${data.publicUrl}?t=${Date.now()}`;
}
