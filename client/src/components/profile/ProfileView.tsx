/**
 * Personal and Public Student Profile View Component for CampusBoard.
 *
 * Matches docs/designs/10-profile-desktop.png with avatar header, role/dept/batch
 * pills, stats summary, Edit Profile modal trigger (personal mode), and tabbed
 * Posts and Comments lists.
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Edit3, MessageSquare, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getInitials } from "@/components/auth/AvatarPicker";
import { EditProfileModal } from "@/components/profile/EditProfileModal";
import { GroupShell } from "@/components/shell/GroupShell";
import { getMyProfile } from "@/lib/api-client";
import { fetchPublicProfile } from "@/lib/api-events-chat";
import { CATEGORY_LABELS, formatRelativeTime } from "@/lib/format-time";

// Props configuring whether the view renders /profile (own) or /users/[id] (public)
interface ProfileViewProps {
  mode: "me" | "public";
  userId?: string;
}

// Student profile workspace displaying metadata, stats, posts, and comments
export function ProfileView({ mode, userId }: ProfileViewProps) {
  const [activeTab, setActiveTab] = useState<"posts" | "comments">("posts");
  const [editOpen, setEditOpen] = useState(false);

  const { data: myProfile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: getMyProfile,
  });

  const resolvedTargetId = mode === "me" ? myProfile?.id : userId;

  const {
    data: publicData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["profile", "public", resolvedTargetId],
    queryFn: () => fetchPublicProfile(resolvedTargetId as string),
    enabled: Boolean(resolvedTargetId),
  });

  const isOwnProfile = mode === "me" || (Boolean(myProfile) && myProfile?.id === userId);
  const posts = publicData?.posts ?? [];
  const comments = publicData?.comments ?? [];
  const solvedCount = posts.filter((p) => p.is_solved).length;
  const totalUpvotes = posts.reduce((acc, p) => acc + Math.max(0, p.vote_score), 0);

  return (
    <GroupShell showGroupHeader={false} showSidebars={false}>
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#111827] shadow-xs hover:bg-gray-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Feed</span>
        </Link>

        {isLoading || !publicData ? (
          isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-[#DC2626]">
              Student profile not found.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
              <div className="cb-shimmer h-28 w-full" />
              <div className="space-y-3 p-6">
                <div className="cb-shimmer h-5 w-44 rounded-md" />
                <div className="cb-shimmer h-3.5 w-64 rounded-md" />
              </div>
            </div>
          )
        ) : (
          <>
            {/* Elevated Profile Header Card with Cover Banner & Stats Strip */}
            <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
              {/* Gradient cover banner */}
              <div className="relative h-28 overflow-hidden bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#4F46E5] dark:from-[#1D4ED8] dark:via-[#2563EB] dark:to-[#3730A3]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 left-1/4 h-28 w-48 rounded-full bg-indigo-300/20 blur-2xl"
                />
              </div>

              <div className="px-6 pb-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="flex flex-wrap items-end gap-4">
                    <div className="-mt-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EFF6FF] text-2xl font-bold text-[#2563EB] shadow-md ring-4 ring-white dark:ring-slate-900">
                      {publicData.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={publicData.avatar_url}
                          alt={publicData.full_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(publicData.full_name)
                      )}
                    </div>

                    <div className="pt-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-xl font-bold text-[#111827]">{publicData.full_name}</h1>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            publicData.role === "admin"
                              ? "bg-amber-100 text-[#D97706]"
                              : "bg-[#EFF6FF] text-[#2563EB]"
                          }`}
                        >
                          {publicData.role === "admin" ? "Admin" : "Student"}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {publicData.department && (
                          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                            {publicData.department}
                          </span>
                        )}
                        {publicData.batch && (
                          <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-medium text-[#4B5563]">
                            {publicData.batch}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isOwnProfile && myProfile && (
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#111827] shadow-2xs transition hover:bg-gray-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </div>

                {publicData.bio && (
                  <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#4B5563]">
                    {publicData.bio}
                  </p>
                )}

                {/* Elevated Activity Stats Strip */}
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#E5E7EB] pt-4 sm:grid-cols-4">
                  <div className="rounded-xl bg-[#F9FAFB] px-3.5 py-2.5">
                    <p className="text-lg font-bold tabular-nums text-[#111827]">{posts.length}</p>
                    <p className="text-[11px] font-medium text-[#6B7280]">Posts</p>
                  </div>
                  <div className="rounded-xl bg-[#F9FAFB] px-3.5 py-2.5">
                    <p className="text-lg font-bold tabular-nums text-[#16A34A]">{solvedCount}</p>
                    <p className="text-[11px] font-medium text-[#6B7280]">Solved</p>
                  </div>
                  <div className="rounded-xl bg-[#F9FAFB] px-3.5 py-2.5">
                    <p className="text-lg font-bold tabular-nums text-[#111827]">{comments.length}</p>
                    <p className="text-[11px] font-medium text-[#6B7280]">Comments</p>
                  </div>
                  <div className="rounded-xl bg-[#F9FAFB] px-3.5 py-2.5">
                    <p className="text-lg font-bold tabular-nums text-[#2563EB]">{totalUpvotes}</p>
                    <p className="text-[11px] font-medium text-[#6B7280]">Upvotes Received</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Posts & Comments Tabs */}
            <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
              <div className="flex items-center gap-2 border-b border-[#E5E7EB] px-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("posts")}
                  className={`border-b-2 px-3 py-3 text-sm font-semibold transition ${
                    activeTab === "posts"
                      ? "border-[#2563EB] text-[#2563EB]"
                      : "border-transparent text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  {isOwnProfile ? "My Posts" : "Posts"}{" "}
                  <span className="ml-1 rounded-full bg-[#F3F4F6] px-2 py-0.5 text-xs text-[#4B5563]">
                    {posts.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("comments")}
                  className={`border-b-2 px-3 py-3 text-sm font-semibold transition ${
                    activeTab === "comments"
                      ? "border-[#2563EB] text-[#2563EB]"
                      : "border-transparent text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  {isOwnProfile ? "My Comments" : "Comments"}{" "}
                  <span className="ml-1 rounded-full bg-[#F3F4F6] px-2 py-0.5 text-xs text-[#4B5563]">
                    {comments.length}
                  </span>
                </button>
              </div>

              <div className="divide-y divide-[#E5E7EB] p-4">
                {activeTab === "posts" ? (
                  posts.length > 0 ? (
                    posts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/posts/${post.id}`}
                        className="block py-3.5 first:pt-1 last:pb-1 hover:opacity-90"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-sm font-semibold text-[#111827] hover:text-[#2563EB]">
                            {post.title}
                          </h2>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                post.board_type === "complaint"
                                  ? "bg-[#FEE2E2] text-[#DC2626]"
                                  : "bg-gray-100 text-[#4B5563]"
                              }`}
                            >
                              {post.board_type === "complaint" ? "Complaint" : "Discussion"}
                            </span>
                            <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                              {CATEGORY_LABELS[post.category]}
                            </span>
                            {post.is_solved && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                Solved
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-1.5 flex items-center gap-4 text-xs text-[#6B7280]">
                          <span className="inline-flex items-center gap-1">
                            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                            {post.vote_score}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                            {post.comment_count}
                          </span>
                          <span>{formatRelativeTime(post.created_at)}</span>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="py-6 text-center text-xs text-[#6B7280]">No public posts yet.</p>
                  )
                ) : comments.length > 0 ? (
                  comments.map((comment) => (
                    <Link
                      key={comment.id}
                      href={`/posts/${comment.post_id}`}
                      className="block py-3 first:pt-1 last:pb-1 hover:opacity-90"
                    >
                      <p className="text-sm text-[#374151]">{comment.body}</p>
                      <p className="mt-1 text-xs text-[#6B7280]">
                        {formatRelativeTime(comment.created_at)}
                      </p>
                    </Link>
                  ))
                ) : (
                  <p className="py-6 text-center text-xs text-[#6B7280]">No comments yet.</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {isOwnProfile && myProfile && (
        <EditProfileModal open={editOpen} profile={myProfile} onClose={() => setEditOpen(false)} />
      )}
    </GroupShell>
  );
}
