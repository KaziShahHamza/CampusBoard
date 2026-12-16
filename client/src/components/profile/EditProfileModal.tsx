/**
 * Edit Profile Modal Component for CampusBoard (/profile).
 *
 * Allows authenticated users to update their Full Name, Department, Batch,
 * Short Bio, and Avatar image (uploaded to Supabase Storage avatars bucket)
 * using React Hook Form + Zod validation.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AvatarPicker } from "@/components/auth/AvatarPicker";
import { updateMyProfile, uploadAvatarFile } from "@/lib/api-client";
import {
  CAMPUS_DEPARTMENTS,
  onboardingSchema,
  type OnboardingFormValues,
} from "@/lib/schemas/auth";
import type { Profile } from "@/types/api";

// Props accepted by the EditProfileModal dialog
interface EditProfileModalProps {
  open: boolean;
  profile: Profile;
  onClose: () => void;
}

// Accessible modal for editing personal profile fields and avatar photo
export function EditProfileModal({ open, profile, onClose }: EditProfileModalProps) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(profile.avatar_url);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      fullName: profile.full_name,
      department: profile.department || "CSE",
      batch: profile.batch || "",
      bio: profile.bio || "",
    },
  });

  // Sync form values when modal opens
  useEffect(() => {
    if (!open) return;
    setSelectedFile(null);
    setPreviewUrl(profile.avatar_url);
    reset({
      fullName: profile.full_name,
      department: profile.department || "CSE",
      batch: profile.batch || "",
      bio: profile.bio || "",
    });
  }, [open, profile, reset]);

  // Revoke temporary blob preview URL on cleanup
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Upload optional new avatar and persist profile changes via PATCH /profiles/me
  const saveMutation = useMutation({
    mutationFn: async (values: OnboardingFormValues) => {
      let avatarUrl = profile.avatar_url;
      if (selectedFile) {
        avatarUrl = await uploadAvatarFile(profile.id, selectedFile);
      }
      return updateMyProfile({
        full_name: values.fullName,
        department: values.department,
        batch: values.batch || null,
        bio: values.bio || null,
        avatar_url: avatarUrl,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated.");
      onClose();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Could not update profile.");
    },
  });

  if (!open) return null;

  const watchedName = watch("fullName") || "";
  const watchedBio = watch("bio") || "";

  return (
    <div
      className="cb-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
      onClick={onClose}
    >
      <div
        className="cb-modal-enter w-full max-w-[520px] rounded-xl border border-[#E5E7EB] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <h2 id="edit-profile-title" className="text-lg font-bold text-[#111827]">
            Edit Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#4B5563] hover:bg-gray-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))}
          noValidate
          className="px-6 pb-6"
        >
          <AvatarPicker
            fullName={watchedName}
            previewUrl={previewUrl}
            onSelectFile={(file, url) => {
              setSelectedFile(file);
              setPreviewUrl(url);
            }}
          />

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="edit-fullname" className="block text-xs font-semibold text-[#111827]">
                Full Name
              </label>
              <input
                id="edit-fullname"
                type="text"
                {...register("fullName")}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] px-3.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
              {errors.fullName && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-department"
                  className="block text-xs font-semibold text-[#111827]"
                >
                  Department
                </label>
                <div className="relative mt-1.5">
                  <select
                    id="edit-department"
                    {...register("department")}
                    className="h-10 w-full appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3 pr-8 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
                  >
                    {CAMPUS_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-batch" className="block text-xs font-semibold text-[#111827]">
                  Batch / Year
                </label>
                <input
                  id="edit-batch"
                  type="text"
                  placeholder="e.g. Batch 2024"
                  {...register("batch")}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#E5E7EB] px-3.5 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="edit-bio" className="block text-xs font-semibold text-[#111827]">
                  Short Bio
                </label>
                <span className="text-xs text-[#6B7280]">{watchedBio.length} / 160</span>
              </div>
              <textarea
                id="edit-bio"
                rows={3}
                maxLength={160}
                {...register("bio")}
                className="mt-1.5 w-full resize-none rounded-lg border border-[#E5E7EB] p-3 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E7EB] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Profile</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
