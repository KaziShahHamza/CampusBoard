/**
 * Reusable Avatar Picker Component for Onboarding and Profile Settings.
 *
 * Displays a circular avatar preview (or 2-letter initials fallback) with a
 * camera button, upload trigger, and client-side MIME + 2 MB size validation.
 */

"use client";

import { Camera, Upload } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import { toast } from "sonner";
import { validateAvatarFile } from "@/lib/api-client";

// Props accepted by the AvatarPicker component
interface AvatarPickerProps {
  fullName: string;
  previewUrl: string | null;
  onSelectFile: (file: File, previewUrl: string) => void;
}

// Derive 2-letter uppercase initials when no avatar image is set
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// Circular avatar preview with upload button matching Figma 03-onboarding
export function AvatarPicker({ fullName, previewUrl, onSelectFile }: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Validate selected image file before passing preview URL to parent
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      toast.error(validationError);
      event.target.value = "";
      return;
    }

    onSelectFile(file, URL.createObjectURL(file));
  };

  return (
    <div className="mt-6 flex items-center gap-4 border-b border-[#E5E7EB] pb-6">
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-[#EFF6FF] text-xl font-bold text-[#2563EB]">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Selected profile avatar preview"
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <span>{getInitials(fullName)}</span>
        )}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Choose profile photo"
          className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-xs hover:bg-blue-700"
        >
          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#111827] transition hover:bg-gray-50"
          >
            <Upload className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
            <span>Upload Photo</span>
          </button>
          <span className="text-xs text-[#6B7280]">(optional)</span>
        </div>
        <p className="mt-1.5 text-xs text-[#6B7280]">
          JPG, PNG, or WEBP, max 2MB. Displays next to your posts and chats.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </div>
  );
}
