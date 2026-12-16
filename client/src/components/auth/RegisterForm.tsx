/**
 * Registration Form Component for CampusBoard (/register).
 *
 * Implements account creation with Full Name, University Email, Department,
 * Batch / Year, Password, and Confirm Password validated via React Hook Form
 * + Zod, storing profile metadata in Supabase Auth for onboarding prefill.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import {
  CAMPUS_DEPARTMENTS,
  registerSchema,
  type RegisterFormValues,
} from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/client";

// Interactive registration form following Figma 02-register designs
export function RegisterForm() {
  const router = useRouter();
  // Password and confirm-password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      department: "CSE",
      batch: "",
      password: "",
      confirmPassword: "",
    },
  });

  // Register a new student account via Supabase Auth
  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: values.fullName,
            department: values.department,
            batch: values.batch || null,
          },
        },
      });

      if (error) {
        toast.error(error.message || "Could not create your account.");
        return;
      }

      if (data.session) {
        toast.success("Account created! Complete your profile to get started.");
        router.push("/onboarding");
        router.refresh();
        return;
      }

      toast.success("Account created! Please check your email to verify before signing in.");
      router.push("/login");
    } catch {
      toast.error("Unable to register right now. Please try again.");
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-[#111827]">Create an account</h2>
      <p className="mt-1 text-sm text-[#4B5563]">
        Join verified students across CSE, EEE &amp; BBA
      </p>

      <div className="mt-5">
        <GoogleAuthButton disabled={isSubmitting} />
      </div>

      {/* Divider */}
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E5E7EB]" />
        <span className="text-xs font-medium text-[#6B7280]">or register with email</span>
        <div className="h-px flex-1 bg-[#E5E7EB]" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
        {/* Full Name */}
        <div>
          <label htmlFor="register-fullname" className="block text-sm font-medium text-[#111827]">
            Full Name
          </label>
          <input
            id="register-fullname"
            type="text"
            autoComplete="name"
            placeholder="Tanvir Ahmed"
            aria-invalid={Boolean(errors.fullName)}
            {...register("fullName")}
            className="mt-1 h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          {errors.fullName && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.fullName.message}
            </p>
          )}
        </div>

        {/* University Email */}
        <div>
          <label htmlFor="register-email" className="block text-sm font-medium text-[#111827]">
            University Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="tanvir.cse@university.edu"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
            className="mt-1 h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          {errors.email && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Department & Batch row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="register-department"
              className="block text-sm font-medium text-[#111827]"
            >
              Department
            </label>
            <div className="relative mt-1">
              <select
                id="register-department"
                aria-invalid={Boolean(errors.department)}
                {...register("department")}
                className="h-11 w-full appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3.5 pr-9 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              >
                {CAMPUS_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                aria-hidden="true"
              />
            </div>
            {errors.department && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.department.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-batch" className="block text-sm font-medium text-[#111827]">
              Batch / Year
            </label>
            <input
              id="register-batch"
              type="text"
              placeholder="e.g. Batch 2024"
              aria-invalid={Boolean(errors.batch)}
              {...register("batch")}
              className="mt-1 h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {errors.batch && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.batch.message}
              </p>
            )}
          </div>
        </div>

        {/* Password */}
        <div>
          <label htmlFor="register-password" className="block text-sm font-medium text-[#111827]">
            Password
          </label>
          <div className="relative mt-1">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a password (min. 8 chars)"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
              className="h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-3.5 pr-10 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6B7280] hover:text-[#111827]"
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

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="register-confirm-password"
            className="block text-sm font-medium text-[#111827]"
          >
            Confirm Password
          </label>
          <div className="relative mt-1">
            <input
              id="register-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
              className="h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-3.5 pr-10 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6B7280] hover:text-[#111827]"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSubmitting ? "Creating Account..." : "Create Account"}</span>
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-[#6B7280]">
        By registering, you agree to CampusBoard{" "}
        <span className="font-medium text-[#2563EB]">Community Guidelines</span>
      </p>

      <p className="mt-4 text-center text-sm text-[#4B5563]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#2563EB] hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}
