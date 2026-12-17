/**
 * Full-Height Live Chat Workspace Component (/chat) for CampusBoard.
 *
 * Matches docs/designs/09-chat-desktop.png with preset channel rail
 * (#general, #academics, #campus-life, #help), live online count, typing
 * indicators, moderation error alerts, and Zod-validated message composer.
 */

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Hash, Send, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { GroupHeaderTabs } from "@/components/shell/GroupHeaderTabs";
import { MobileBottomNav } from "@/components/shell/MobileBottomNav";
import { TopNavbar } from "@/components/shell/TopNavbar";
import { useCampusChat } from "@/hooks/useCampusChat";
import { getMyProfile } from "@/lib/api-client";
import { fetchChatChannels } from "@/lib/api-events-chat";

// Fallback preset channel list while channels query hydrates
const DEFAULT_CHANNELS = [
  { slug: "general", name: "General", description: "Campus-wide student lounge" },
  { slug: "academics", name: "Academics", description: "Coursework, exams, and study groups" },
  { slug: "campus-life", name: "Campus Life", description: "Clubs, hostels, and campus buzz" },
  { slug: "help", name: "Help Desk", description: "Quick peer support and campus questions" },
];

// Zod schema for chat message composer
const chatInputSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Type a message to send.")
    .max(2000, "Message must be 2000 characters or fewer."),
});

type ChatInputValues = z.infer<typeof chatInputSchema>;

// Real-time split chat workspace for /chat
export function LiveChatView() {
  const [activeSlug, setActiveSlug] = useState("general");

  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
  });

  const { data: channels } = useQuery({
    queryKey: ["chat", "channels"],
    queryFn: fetchChatChannels,
  });

  const {
    messages,
    isLoadingHistory,
    isConnected,
    onlineCount,
    typingPeers,
    moderationError,
    clearModerationError,
    notifyTyping,
    sendMessage,
  } = useCampusChat(activeSlug);

  const { register, handleSubmit, reset } = useForm<ChatInputValues>({
    resolver: zodResolver(chatInputSchema),
    defaultValues: { content: "" },
  });

  const channelList = channels && channels.length > 0 ? channels : DEFAULT_CHANNELS;
  const activeChannel =
    channelList.find((ch) => ch.slug === activeSlug) || channelList[0];

  // Submit moderated message over Socket.IO
  const onSubmit = (values: ChatInputValues) => {
    sendMessage(values.content);
    reset({ content: "" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F4F6]">
      <TopNavbar
        profile={profile ?? null}
        searchPlaceholder="Live Campus Chat..."
      />

      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-4 px-4 py-4 pb-20 md:pb-4">
        <GroupHeaderTabs />

        {/* Split Chat Card */}
        <section className="flex min-h-[580px] flex-1 flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs md:flex-row">
          {/* Left channel sidebar */}
          <aside className="flex shrink-0 flex-col justify-between border-b border-[#E5E7EB] bg-[#F9FAFB] md:w-60 md:border-b-0 md:border-r">
            <div className="p-4">
              <h2 className="px-2 text-xs font-bold tracking-wider text-[#6B7280] uppercase">
                Channels
              </h2>
              <nav aria-label="Chat channels" className="mt-2.5 flex gap-1.5 overflow-x-auto md:flex-col">
                {channelList.map((ch) => {
                  const isActive = ch.slug === activeSlug;
                  return (
                    <button
                      key={ch.slug}
                      type="button"
                      onClick={() => setActiveSlug(ch.slug)}
                      className={`flex shrink-0 items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                        isActive
                          ? "bg-[#EFF6FF] text-[#2563EB]"
                          : "text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Hash className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{ch.slug}</span>
                      </span>
                      {isActive && (
                        <span className="h-2 w-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Online presence & retention footer */}
            <div className="hidden border-t border-[#E5E7EB] p-4 md:block">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                  {isConnected && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16A34A] opacity-60" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      isConnected ? "bg-[#16A34A]" : "bg-amber-400"
                    }`}
                  />
                </span>
                <span>
                  {onlineCount} {onlineCount === 1 ? "student" : "students"} online
                </span>
              </p>
              <p className="mt-1 text-[11px] text-[#6B7280]">Showing last 100 messages</p>
            </div>
          </aside>

          {/* Main chat stream & composer */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Channel top header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-[#111827]">#{activeChannel.slug}</h1>
                <span className="text-xs text-[#6B7280]">— {activeChannel.description}</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>AI &amp; Slang Moderation active</span>
              </span>
            </div>

            <ChatMessageList
              messages={messages}
              currentUserId={profile?.id ?? null}
              isLoading={isLoadingHistory}
            />

            {/* Typing indicator & inline moderation error */}
            <div className="px-5 pb-2">
              {typingPeers.length > 0 && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280]">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="cb-typing-dot h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                    <span
                      className="cb-typing-dot h-1.5 w-1.5 rounded-full bg-[#2563EB]"
                      style={{ animationDelay: "150ms" }}
                    />
                    <span
                      className="cb-typing-dot h-1.5 w-1.5 rounded-full bg-[#2563EB]"
                      style={{ animationDelay: "300ms" }}
                    />
                  </span>
                  <span>
                    {typingPeers.map((p) => p.fullName).join(", ")}{" "}
                    {typingPeers.length === 1 ? "is" : "are"} typing...
                  </span>
                </div>
              )}

              {moderationError && (
                <div
                  role="alert"
                  className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]"
                >
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{moderationError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearModerationError}
                    className="text-xs font-semibold underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>

            {/* Message composer */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="flex items-center gap-2.5 border-t border-[#E5E7EB] px-5 py-3.5"
            >
              <input
                type="text"
                placeholder={`Message #${activeChannel.slug}...`}
                aria-label={`Message #${activeChannel.slug}`}
                {...register("content", { onChange: notifyTyping })}
                className="h-10 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
              <button
                type="submit"
                disabled={!isConnected}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                <span>Send</span>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      </div>
      <MobileBottomNav />
    </div>
  );
}
