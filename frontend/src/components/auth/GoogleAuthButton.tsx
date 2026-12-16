/**
 * Continue with Google OAuth Button for CampusBoard Auth Screens.
 *
 * Initiates Supabase Google OAuth login with a callback redirect to
 * /auth/callback and displays accessible loading feedback while redirecting.
 */

"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

// Props accepted by the Google OAuth trigger button
interface GoogleAuthButtonProps {
  disabled?: boolean;
}

// Primary Google OAuth sign-in button matching Figma auth cards
export function GoogleAuthButton({ disabled = false }: GoogleAuthButtonProps) {
  // Loading state while Supabase prepares the Google OAuth redirect
  const [isLoading, setIsLoading] = useState(false);

  // Start Google OAuth sign-in flow via Supabase Auth
  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        toast.error(error.message || "Could not start Google sign-in.");
        setIsLoading(false);
      }
    } catch {
      toast.error("Unable to connect to authentication service.");
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleGoogleLogin}
      disabled={disabled || isLoading}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {/* Official 4-color Google G vector mark */}
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
        />
      </svg>
      <span>{isLoading ? "Redirecting to Google..." : "Continue with Google"}</span>
    </button>
  );
}
