/**
 * Login Form Component for CampusBoard (/login).
 *
 * Implements email/password sign-in with React Hook Form + Zod validation,
 * password visibility toggle, Google OAuth entry, and automatic onboarding
 * redirect detection via GET /api/v1/profiles/me.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  DEMO_LOGIN_PASSWORD,
  DemoLoginSection,
  type DemoAccountOption,
} from "@/components/auth/DemoLoginSection";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { getMyProfile } from "@/lib/api-client";
import { loginSchema, type LoginFormValues } from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/client";

// Props accepted by the LoginForm component
interface LoginFormProps {
  nextPath?: string;
}

// Sanitize a post-login redirect path so external redirects are blocked
function resolveSafeNextPath(nextPath?: string): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/";
  }
  return nextPath;
}

// Interactive email + password login form following Figma 01-login designs
export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  // Password input visibility toggle and active 1-click demo email state
  const [showPassword, setShowPassword] = useState(false);
  const [activeDemoEmail, setActiveDemoEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // Authenticate with Supabase Auth and route based on onboarding status
  const signInWithCredentials = async (email: string, password: string) => {
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        toast.error(error.message || "Invalid email or password.");
        return;
      }

      // Check backend profile to determine whether first-login onboarding is required
      try {
        const profile = await getMyProfile();
        if (!profile.onboarding_completed) {
          router.push("/onboarding");
          router.refresh();
          return;
        }
      } catch {
        // Proceed to target route if profile sync will retry on load
      }

      toast.success("Signed in successfully.");
      router.push(resolveSafeNextPath(nextPath));
      router.refresh();
    } catch {
      toast.error("Unable to sign in right now. Please try again.");
    }
  };

  // Handle standard email/password form submission
  const onSubmit = async (values: LoginFormValues) => {
    await signInWithCredentials(values.email, values.password);
  };

  // Handle 1-click Demo Login button selection
  const handleDemoSignIn = async (account: DemoAccountOption) => {
    setActiveDemoEmail(account.email);
    try {
      await signInWithCredentials(account.email, DEMO_LOGIN_PASSWORD);
    } finally {
      setActiveDemoEmail(null);
    }
  };

  const isBusy = isSubmitting || Boolean(activeDemoEmail);

  return (
    <div>
      <h2 className="text-2xl font-bold text-[#111827]">Welcome back</h2>
      <p className="mt-1 text-sm text-[#4B5563]">
        Sign in to access your campus feed and groups
      </p>

      <div className="mt-6">
        <GoogleAuthButton disabled={isBusy} />
      </div>

      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E5E7EB]" />
        <span className="text-xs font-medium text-[#6B7280]">or continue with email</span>
        <div className="h-px flex-1 bg-[#E5E7EB]" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Email field */}
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-[#111827]">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="student.cse@university.edu"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
            className="mt-1.5 h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          {errors.email && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password field with show/hide toggle */}
        <div>
          <label htmlFor="login-password" className="block text-sm font-medium text-[#111827]">
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
              className="h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-3.5 pr-10 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6B7280] hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isBusy}
          className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? "Signing In..." : "Sign In"}</span>
        </button>
      </form>

      <DemoLoginSection
        disabled={isBusy}
        activeEmail={activeDemoEmail}
        onSelectDemo={handleDemoSignIn}
      />

      <p className="mt-6 text-center text-sm text-[#4B5563]">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-semibold text-[#2563EB] hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
