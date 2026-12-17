/**
 * Auto-Scrolling Chat Message List Component for CampusBoard Live Chat.
 *
 * Renders up to 100 retained messages per channel with clickable sender avatars
 * and names, department pills, timestamps, and distinct own-message styling.
 */

"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { getInitials } from "@/components/auth/AvatarPicker";
import type { ChatMessageItem } from "@/types/api";

// Props accepted by the ChatMessageList component
interface ChatMessageListProps {
  messages: ChatMessageItem[];
  currentUserId: string | null;
  isLoading: boolean;
}

// Format a message timestamp as short local clock time (e.g., "12:18 PM")
function formatClockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

// Scrollable message feed matching docs/designs/09-chat-desktop.png
export function ChatMessageList({
  messages,
  currentUserId,
  isLoading,
}: ChatMessageListProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Scroll smoothly to the newest message whenever the list updates
  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages.length]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-xs text-[#6B7280]">
        Loading recent channel messages...
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <p className="text-sm font-semibold text-[#111827]">No messages here yet</p>
        <p className="mt-1 text-xs text-[#6B7280]">
          Say hello to start the conversation! Channels keep the latest 100 messages.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
      {messages.map((msg) => {
        const isOwn = Boolean(currentUserId && msg.sender?.id === currentUserId);
        const senderName = msg.sender?.full_name || "Campus Member";

        return (
          <div
            key={msg.id}
            className={`cb-msg-enter flex items-start gap-3 ${isOwn ? "flex-row-reverse" : ""}`}
          >
            {/* Sender avatar */}
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold ${
                isOwn ? "bg-[#2563EB] text-white" : "bg-[#EFF6FF] text-[#2563EB]"
              }`}
            >
              {msg.sender?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={msg.sender.avatar_url}
                  alt={senderName}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(senderName)
              )}
            </span>

            {/* Sender header + bubble */}
            <div className={`flex max-w-[75%] flex-col ${isOwn ? "items-end" : "items-start"}`}>
              <div
                className={`flex flex-wrap items-center gap-1.5 text-xs ${
                  isOwn ? "flex-row-reverse" : ""
                }`}
              >
                {msg.sender ? (
                  <Link
                    href={`/users/${msg.sender.id}`}
                    className="font-semibold text-[#111827] hover:text-[#2563EB] hover:underline"
                  >
                    {senderName}
                  </Link>
                ) : (
                  <span className="font-semibold text-[#111827]">{senderName}</span>
                )}
                {msg.sender?.department && (
                  <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                    {msg.sender.department}
                  </span>
                )}
                <span className="text-[11px] text-[#6B7280]">{formatClockTime(msg.created_at)}</span>
              </div>

              <div
                className={`mt-1 whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isOwn
                    ? "rounded-tr-xs bg-[#2563EB] text-white"
                    : "rounded-tl-xs bg-[#F3F4F6] text-[#111827]"
                }`}
              >
                {msg.content}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
