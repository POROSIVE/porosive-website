import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchPublicProjects, type ForumReplyItem, type ForumThreadItem, type ThreadCategory, type ThreadStatus } from "@/utils/lib/portal";
import Threads from "../threads";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("forum_threads")
    .select("title")
    .eq("id", id)
    .maybeSingle();
  return {
    title: data?.title ? `Forum Thread / ${data.title}` : "Forum Thread",
    description: "forum thread discussion.",
  };
}

export default async function ThreadDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: threadRow, error } = await supabase
    .from("forum_threads")
    .select("id, project_id, author_id, title, body, category, status, is_pinned, upvotes_count, replies_count, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();
  if (error || !threadRow) {
    notFound();
  }
  const [projects, repliesRes, viewerProfileRes, viewerStaffRes] = await Promise.all([
    fetchPublicProjects(supabase),
    supabase
      .from("forum_replies")
      .select("id, thread_id, parent_id, author_id, body, is_solution, upvotes_count, created_at, updated_at")
      .eq("thread_id", id)
      .order("is_solution", { ascending: false })
      .order("created_at", { ascending: true }),
    user
      ? supabase.from("profiles").select("username").eq("id", user.id).single()
      : Promise.resolve({ data: null }),
    user
      ? supabase.from("organization_members").select("role").eq("user_id", user.id).in("role", ["owner", "admin", "developer"]).limit(1)
      : Promise.resolve({ data: [] }),
  ]);
  const replyRows = repliesRes.data ?? [];
  const authorIds = Array.from(new Set([threadRow.author_id, ...replyRows.map((r) => r.author_id)].filter(Boolean)));
  const replyIds = replyRows.map((r) => r.id);
  const [profilesRes, threadVoteRes, replyVoteRes] = await Promise.all([
    authorIds.length > 0
      ? supabase.from("profiles").select("id, username").in("id", authorIds)
      : Promise.resolve({ data: [] as { id: string; username: string | null }[] }),
    user
      ? supabase.from("forum_votes").select("value").eq("user_id", user.id).eq("thread_id", id).maybeSingle()
      : Promise.resolve({ data: null }),
    user && replyIds.length > 0
      ? supabase.from("forum_votes").select("reply_id, value").eq("user_id", user.id).in("reply_id", replyIds)
      : Promise.resolve({ data: [] as { reply_id: string | null; value: number }[] }),
  ]);
  const profileMap = new Map<string, string>();
  for (const p of profilesRes.data ?? []) {
    if (p.id) {
      profileMap.set(p.id, p.username?.trim() || "member");
    }
  }
  const replyVoteMap = new Map<string, number>();
  for (const v of replyVoteRes.data ?? []) {
    if (v.reply_id) {
      replyVoteMap.set(v.reply_id, Number(v.value) || 0);
    }
  }
  const project = projects.find((p) => p.id === threadRow.project_id) ?? null;
  const thread: ForumThreadItem = {
    id: threadRow.id,
    project_id: threadRow.project_id ?? null,
    author_id: threadRow.author_id,
    title: threadRow.title,
    body: threadRow.body,
    category: (threadRow.category as ThreadCategory) ?? "support",
    status: (threadRow.status as ThreadStatus) ?? "open",
    is_pinned: Boolean(threadRow.is_pinned),
    upvotes_count: Number(threadRow.upvotes_count) || 0,
    replies_count: Number(threadRow.replies_count) || 0,
    created_at: threadRow.created_at,
    updated_at: threadRow.updated_at,
    author_username: profileMap.get(threadRow.author_id) ?? "member",
    project_name: project?.name ?? null,
    project_slug: project?.slug ?? null,
    user_vote: Number(threadVoteRes.data?.value) || 0,
  };
  const replies: ForumReplyItem[] = replyRows.map((row) => ({
    id: row.id,
    thread_id: row.thread_id,
    parent_id: row.parent_id ?? null,
    author_id: row.author_id,
    body: row.body,
    is_solution: Boolean(row.is_solution),
    upvotes_count: Number(row.upvotes_count) || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author_username: profileMap.get(row.author_id) ?? "member",
    user_vote: replyVoteMap.get(row.id) ?? 0,
  }));
  const isStaff = (viewerStaffRes.data?.length ?? 0) > 0;
  return (
    <Threads
      user={user}
      viewerProfile={viewerProfileRes.data ?? null}
      isStaff={isStaff}
      project={project}
      initialThread={thread}
      initialReplies={replies}
    />
  );
}