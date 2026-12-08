// WHOEVER TOUCH AND MESS WITH THIS CODE OTHER THAN ME WILL BE BANNED, FK YOU NEXTJS AND YOUR WEIRD ERROR MSG SHIT
import type { SupabaseClient } from "@supabase/supabase-js";

export type ThreadCategory = "support" | "bug" | "feature" | "discussion" | "announcement";
export type ThreadStatus = "open" | "solved" | "closed";
export type ProjectItem = {
  id: string;
  organization_id: string | null;
  organization_name: string | null;
  slug: string;
  name: string;
  description: string;
  project_type: string;
  repo_url: string | null;
  image_url: string | null;
  enabled: boolean;
  created_at: string | null;
};
export type ForumThreadItem = {
  id: string;
  project_id: string | null;
  author_id: string;
  title: string;
  body: string;
  category: ThreadCategory;
  status: ThreadStatus;
  is_pinned: boolean;
  upvotes_count: number;
  replies_count: number;
  created_at: string;
  updated_at: string;
  author_username: string;
  project_name: string | null;
  project_slug: string | null;
  user_vote?: number;
};
export type ForumReplyItem = {
  id: string;
  thread_id: string;
  parent_id: string | null;
  author_id: string;
  body: string;
  is_solution: boolean;
  upvotes_count: number;
  created_at: string;
  updated_at: string;
  author_username: string;
  is_staff?: boolean;
  user_vote?: number;
};
export type UserReplySummary = {
  id: string;
  thread_id: string;
  thread_title: string;
  body: string;
  is_solution: boolean;
  upvotes_count: number;
  created_at: string;
};
export type ProjectDocItem = {
  id: string;
  project_id: string;
  slug: string;
  title: string;
  summary: string;
  section: string;
  content: string;
  sort_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export const CATEGORY_LABELS: Record<ThreadCategory, string> = {
  support: "Support",
  bug: "Bug Report",
  feature: "Feature",
  discussion: "Discussion",
  announcement: "Official",
};
export const STATUS_LABELS: Record<ThreadStatus, string> = {
  open: "Open",
  solved: "Solved",
  closed: "Closed",
};
export const PROJECT_TYPE_LABELS: Record<string, string> = {
  oss: "Open Source",
  commercial: "Commercial",
  game: "Game",
  platform: "Platform",
  tool: "Tool",
  service: "Service",
};

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSeconds < 60) return "just now";
  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function getProjectTypeLabel(type: string | null | undefined): string {
  if (!type) return "Project";
  return PROJECT_TYPE_LABELS[type.toLowerCase()] ?? type;
}

export async function fetchPublicProjects(supabase: SupabaseClient, organizationName?: string): Promise<ProjectItem[]> {
  let query = supabase
    .from("project_public_info")
    .select("*")
    .order("name", { ascending: true });
  if (organizationName) {
    query = query.ilike("organization_name", organizationName);
  }
  const { data, error } = await query;
  if (error || !data) {
    return [];
  }
  return data
    .filter((row) => row && row.id && row.slug && row.name && row.enabled !== false)
    .map((row) => ({
      id: String(row.id),
      organization_id: row.organization_id ? String(row.organization_id) : null,
      organization_name: typeof row.organization_name === "string" ? row.organization_name : null,
      slug: String(row.slug),
      name: String(row.name),
      description: typeof row.description === "string" ? row.description : "",
      project_type: typeof row.project_type === "string" && row.project_type.length > 0 ? row.project_type : "oss",
      repo_url: typeof row.repo_url === "string" ? row.repo_url : null,
      image_url: typeof row.image_url === "string" ? row.image_url : null,
      enabled: row.enabled !== false,
      created_at: row.created_at ? String(row.created_at) : null,
    }));
}

export async function fetchForumThreads(supabase: SupabaseClient, projects: ProjectItem[], userId?: string | null, limit = 40): Promise<{ threads: ForumThreadItem[]; schemaReady: boolean }> {
  const { data, error } = await supabase
    .from("forum_threads")
    .select("id, project_id, author_id, title, body, category, status, is_pinned, upvotes_count, replies_count, created_at, updated_at")
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    return { threads: [], schemaReady: false };
  }
  const rows = data ?? [];
  if (rows.length === 0) {
    return { threads: [], schemaReady: true };
  }
  const authorIds = Array.from(new Set(rows.map((r) => r.author_id).filter(Boolean)));
  const threadIds = rows.map((r) => r.id);
  const [profileRes, voteRes] = await Promise.all([
    authorIds.length > 0
      ? supabase.from("profiles").select("id, username").in("id", authorIds)
      : Promise.resolve({ data: [] as { id: string; username: string | null }[] }),
    userId && threadIds.length > 0
      ? supabase.from("forum_votes").select("thread_id, value").eq("user_id", userId).in("thread_id", threadIds)
      : Promise.resolve({ data: [] as { thread_id: string | null; value: number }[] }),
  ]);
  const profileMap = new Map<string, string>();
  for (const p of profileRes.data ?? []) {
    if (p.id) {
      profileMap.set(p.id, p.username?.trim() || "member");
    }
  }
  const voteMap = new Map<string, number>();
  for (const v of voteRes.data ?? []) {
    if (v.thread_id) {
      voteMap.set(v.thread_id, Number(v.value) || 0);
    }
  }
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const threads: ForumThreadItem[] = rows.map((row) => {
    const project = row.project_id ? projectMap.get(row.project_id) : undefined;
    return {
      id: row.id,
      project_id: row.project_id ?? null,
      author_id: row.author_id,
      title: row.title,
      body: row.body,
      category: (row.category as ThreadCategory) ?? "support",
      status: (row.status as ThreadStatus) ?? "open",
      is_pinned: Boolean(row.is_pinned),
      upvotes_count: Number(row.upvotes_count) || 0,
      replies_count: Number(row.replies_count) || 0,
      created_at: row.created_at,
      updated_at: row.updated_at,
      author_username: profileMap.get(row.author_id) ?? "member",
      project_name: project?.name ?? null,
      project_slug: project?.slug ?? null,
      user_vote: voteMap.get(row.id) ?? 0,
    };
  });
  return { threads, schemaReady: true };
}

export async function fetchUserForumActivity(supabase: SupabaseClient, userId: string, projects: ProjectItem[]): Promise<{ threads: ForumThreadItem[]; replies: UserReplySummary[] }> {
  const [threadsRes, repliesRes] = await Promise.all([
    supabase
      .from("forum_threads")
      .select("id, project_id, author_id, title, body, category, status, is_pinned, upvotes_count, replies_count, created_at, updated_at")
      .eq("author_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("forum_replies")
      .select("id, thread_id, body, is_solution, upvotes_count, created_at")
      .eq("author_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const threads: ForumThreadItem[] = (threadsRes.data ?? []).map((row) => {
    const project = row.project_id ? projectMap.get(row.project_id) : undefined;
    return {
      id: row.id,
      project_id: row.project_id ?? null,
      author_id: row.author_id,
      title: row.title,
      body: row.body,
      category: (row.category as ThreadCategory) ?? "support",
      status: (row.status as ThreadStatus) ?? "open",
      is_pinned: Boolean(row.is_pinned),
      upvotes_count: Number(row.upvotes_count) || 0,
      replies_count: Number(row.replies_count) || 0,
      created_at: row.created_at,
      updated_at: row.updated_at,
      author_username: "you",
      project_name: project?.name ?? null,
      project_slug: project?.slug ?? null,
    };
  });
  const replyRows = repliesRes.data ?? [];
  const replyThreadIds = Array.from(new Set(replyRows.map((r) => r.thread_id).filter(Boolean)));
  const parentThreadsRes = replyThreadIds.length > 0
    ? await supabase.from("forum_threads").select("id, title").in("id", replyThreadIds)
    : { data: [] as { id: string; title: string }[] };
  const titleMap = new Map<string, string>();
  for (const t of parentThreadsRes.data ?? []) {
    titleMap.set(t.id, t.title);
  }
  const replies: UserReplySummary[] = replyRows.map((r) => ({
    id: r.id,
    thread_id: r.thread_id,
    thread_title: titleMap.get(r.thread_id) ?? "Forum Thread",
    body: r.body,
    is_solution: Boolean(r.is_solution),
    upvotes_count: Number(r.upvotes_count) || 0,
    created_at: r.created_at,
  }));
  return { threads, replies };
}

export async function fetchPublishedDocs(supabase: SupabaseClient, projectId?: string): Promise<{ docs: ProjectDocItem[]; schemaReady: boolean }> {
  let query = supabase
    .from("project_docs")
    .select("id, project_id, slug, title, summary, section, content, sort_order, published, created_at, updated_at")
    .eq("published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (projectId) {
    query = query.eq("project_id", projectId);
  }
  const { data, error } = await query;
  if (error) {
    return { docs: [], schemaReady: false };
  }
  return { docs: (data ?? []) as ProjectDocItem[], schemaReady: true };
}
