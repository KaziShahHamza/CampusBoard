/**
 * Sub-Controls for the CampusBoard Create Post Modal.
 *
 * Renders the Discussion/Complaint board switcher, the complaint-only
 * Anonymous toggle switch, and the AI & Slang Moderation reminder banner.
 */

"use client";

import { AlertCircle, EyeOff, ShieldCheck } from "lucide-react";
import type { BoardType } from "@/types/api";

// Props for the Discussion vs. Complaint segmented board switcher
interface BoardTypeSelectorProps {
  boardType: BoardType;
  onSelect: (board: BoardType) => void;
}

// Segmented toggle choosing between Discussion Feed and Complain Board
export function BoardTypeSelector({ boardType, onSelect }: BoardTypeSelectorProps) {
  const isComplaint = boardType === "complaint";

  return (
    <div>
      <span className="block text-xs font-semibold text-[#111827]">Board</span>
      <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-1">
        <button
          type="button"
          onClick={() => onSelect("discussion")}
          className={`h-9 rounded-md text-xs font-semibold transition ${
            !isComplaint
              ? "bg-white text-[#2563EB] shadow-xs"
              : "text-[#4B5563] hover:text-[#111827]"
          }`}
        >
          Discussion
        </button>
        <button
          type="button"
          onClick={() => onSelect("complaint")}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition ${
            isComplaint
              ? "border border-red-200 bg-[#FEF2F2] text-[#DC2626] shadow-xs"
              : "text-[#4B5563] hover:text-[#111827]"
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Complaint</span>
        </button>
      </div>
    </div>
  );
}

// Props for the complaint-only anonymous posting switch
interface AnonymousToggleProps {
  checked: boolean;
  onToggle: () => void;
}

// Indigo toggle card allowing students to hide identity on Complain Board posts
export function AnonymousToggle({ checked, onToggle }: AnonymousToggleProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-indigo-100 bg-[#EEF2FF] px-3.5 py-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#4F46E5]">
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold text-[#111827]">Post Anonymously</p>
          <p className="text-[11px] text-[#4B5563]">
            Hides your name &amp; photo as &quot;Anonymous Student&quot;
          </p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Post Anonymously"
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          checked ? "bg-[#4F46E5]" : "bg-gray-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

// Passive reminder that dual-layer AI & Slang Moderation screens all posts
export function ModerationNotice() {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-xs text-[#4B5563]">
      <ShieldCheck className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
      <span>
        AI &amp; Slang Moderation automatically checks posts to keep campus discussions respectful.
      </span>
    </div>
  );
}
