/**
 * First-Login Onboarding Form Component for CampusBoard (/onboarding).
 *
 * Loads existing profile/Supabase metadata, delegates avatar selection to
 * AvatarPicker, validates Full Name, Department, Batch, and Short Bio via
 * React Hook Form + Zod, and marks onboarding_completed=true.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, ChevronDown, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AvatarPicker } from "@/components/auth/AvatarPicker";
import { getMyProfile, updateMyProfile, uploadAvatarFile } from "@/lib/api-client";
import {
  CAMPUS_DEPARTMENTS,
  onboardingSchema,
  type OnboardingFormValues,
} from "@/lib/schemas/auth";
import { createClient } from "@/lib/supabase/client";

// Interactive onboarding form following Figma 03-onboarding designs
export function OnboardingForm() {
  const router = useRouter();

  // Authenticated user ID and optional avatar file/preview state
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [isPrefilling, setIsPrefilling] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      fullName: "",
      department: "CSE",
      batch: "",
      bio: "",
    },
  });

  // Watch fullName and bio for live avatar initials and 160-char counter
  const watchedFullName = watch("fullName") || "";
  const watchedBio = watch("bio") || "";

  // Keep latest router reference without re-triggering the mount prefill effect
  const routerRef = useRef(router);
  routerRef.current = router;

  // Prefill onboarding fields once on mount from backend profile and Auth metadata
  useEffect(() => {
    let active = true;
    async function loadInitialProfile() {
      try {
        const supabase = createClient();
        const [{ data: userResult }, profile] = await Promise.all([
          supabase.auth.getUser(),
          getMyProfile().catch(() => null),
        ]);
        if (!active) return;

        if (profile?.onboarding_completed) {
          routerRef.current.replace("/");
          return;
        }

        const meta = (userResult.user?.user_metadata || {}) as Record<string, unknown>;
        setUserId(profile?.id || userResult.user?.id || null);

        if (profile?.avatar_url) {
          setAvatarPreviewUrl(profile.avatar_url);
        }

        const initialName =
          profile?.full_name ||
          (typeof meta.full_name === "string" ? meta.full_name : "") ||
          "";
        const initialDepartment =
          profile?.department ||
          (typeof meta.department === "string" ? meta.department : "CSE") ||
          "CSE";
        const initialBatch =
          profile?.batch || (typeof meta.batch === "string" ? meta.batch : "") || "";

        reset({
          fullName: initialName,
          department: initialDepartment,
          batch: initialBatch,
          bio: profile?.bio || "",
        });
      } finally {
        if (active) setIsPrefilling(false);
      }
    }
    loadInitialProfile();
    return () => {
      active = false;
    };
  }, [reset]);

  // Revoke local blob URL on unmount or replacement
  useEffect(() => {
    return () => {
      if (avatarPreviewUrl && avatarPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  // Upload optional avatar and save completed profile via PATCH /profiles/me
  const onSubmit = async (values: OnboardingFormValues) => {
    try {
      let uploadedAvatarUrl: string | undefined;
      if (selectedFile && userId) {
        uploadedAvatarUrl = await uploadAvatarFile(userId, selectedFile);
      }

      await updateMyProfile({
        full_name: values.fullName,
        department: values.department,
        batch: values.batch || null,
        bio: values.bio || null,
        ...(uploadedAvatarUrl ? { avatar_url: uploadedAvatarUrl } : {}),
        onboarding_completed: true,
      });

      toast.success("Profile completed! Welcome to CampusBoard.");
      router.push("/");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save profile.";
      toast.error(message);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#111827]">Complete your student profile</h1>
      <p className="mt-1 text-sm text-[#4B5563]">Help your classmates recognize you.</p>

      <AvatarPicker
        fullName={watchedFullName}
        previewUrl={avatarPreviewUrl}
        onSelectFile={(file, preview) => {
          setSelectedFile(file);
          setAvatarPreviewUrl(preview);
        }}
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
        {/* Full Name */}
        <div>
          <label htmlFor="onboarding-fullname" className="block text-sm font-medium text-[#111827]">
            Full Name <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="onboarding-fullname"
            type="text"
            placeholder="Nafisa Rahman"
            disabled={isPrefilling}
            aria-invalid={Boolean(errors.fullName)}
            {...register("fullName")}
            className="mt-1.5 h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          {errors.fullName && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.fullName.message}
            </p>
          )}
        </div>

        {/* Department & Batch / Year */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="onboarding-department"
              className="block text-sm font-medium text-[#111827]"
            >
              Department <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative mt-1.5">
              <select
                id="onboarding-department"
                disabled={isPrefilling}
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
            <p className="mt-1 text-xs text-[#6B7280]">CSE, EEE, BBA, Civil, English, Law</p>
            {errors.department && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.department.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="onboarding-batch" className="block text-sm font-medium text-[#111827]">
              Batch / Year <span className="font-normal text-[#6B7280]">(optional)</span>
            </label>
            <input
              id="onboarding-batch"
              type="text"
              placeholder="e.g. Batch 2024"
              disabled={isPrefilling}
              aria-invalid={Boolean(errors.batch)}
              {...register("batch")}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {errors.batch && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.batch.message}
              </p>
            )}
          </div>
        </div>

        {/* Short Bio with live character counter */}
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="onboarding-bio" className="block text-sm font-medium text-[#111827]">
              Short Bio <span className="font-normal text-[#6B7280]">(optional)</span>
            </label>
            <span className="text-xs text-[#6B7280]">{watchedBio.length} / 160</span>
          </div>
          <textarea
            id="onboarding-bio"
            rows={3}
            maxLength={160}
            disabled={isPrefilling}
            placeholder="Tell classmates about your interests, clubs, or courses (e.g., CSE 3rd year · Programming Club member)..."
            aria-invalid={Boolean(errors.bio)}
            {...register("bio")}
            className="mt-1.5 w-full resize-none rounded-lg border border-[#E5E7EB] bg-white p-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          {errors.bio && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.bio.message}
            </p>
          )}
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting || isPrefilling}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <>
              <span>Enter CampusBoard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-[#6B7280]">
        You can update your photo, department, and bio anytime in Profile Settings.
      </p>
    </div>
  );
}
