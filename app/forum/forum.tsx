"use client";
import { useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSettings } from "@/components/settings_provider";
import { createClient } from "@/utils/lib/supabase/client";
import { CATEGORY_LABELS, STATUS_LABELS, formatRelativeTime, getProjectTypeLabel, type ForumThreadItem, type ProjectItem, type ThreadCategory, type ThreadStatus } from "@/utils/lib/portal";

type Profile = { username: string | null };
type SortMode = "hot" | "new" | "top" | "unanswered";
type Props = {
  user: User | null;
  profile: Profile | null;
  projects: ProjectItem[];
  initialThreads: ForumThreadItem[];
  schemaReady: boolean;
  initialTopic: string;
  initialCategory: string;
  initialQuery: string;
  openComposerInitially: boolean;
  initialSubscribedIds: string[];
};

const CATEGORIES: Array<"all" | ThreadCategory> = ["all", "support", "bug", "feature", "discussion", "announcement"];

export default function ForumPage({ user, profile, projects, initialThreads, schemaReady, initialTopic, initialCategory, initialQuery, openComposerInitially, initialSubscribedIds }: Props) {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [threads, setThreads] = useState<ForumThreadItem[]>(initialThreads);
  const [selectedTopic, setSelectedTopic] = useState<string>(initialTopic);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    CATEGORIES.includes(initialCategory as "all" | ThreadCategory) ? initialCategory : "all"
  );
  const [selectedStatus, setSelectedStatus] = useState<"all" | ThreadStatus>("all");
  const [sortMode, setSortMode] = useState<SortMode>("hot");
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [composerOpen, setComposerOpen] = useState<boolean>(openComposerInitially && Boolean(user));
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newCategory, setNewCategory] = useState<ThreadCategory>("support");
  const [newProjectId, setNewProjectId] = useState<string>(() => {
    const matched = projects.find((p) => p.slug === initialTopic);
    return matched ? matched.id : "";
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [subscribedIds, setSubscribedIds] = useState<string[]>(initialSubscribedIds);
  const [subBusyId, setSubBusyId] = useState<string | null>(null);
  const activeProject = useMemo(
    () => projects.find((p) => p.slug === selectedTopic) ?? null,
    [projects, selectedTopic]
  );

  const visibleThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = threads.filter((t) => {
      if (selectedTopic !== "all" && t.project_slug !== selectedTopic) {
        return false;
      }
      if (selectedCategory !== "all" && t.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== "all" && t.status !== selectedStatus) {
        return false;
      }
      if (sortMode === "unanswered" && t.replies_count > 0) {
        return false;
      }
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q) ||
        (t.project_name?.toLowerCase().includes(q) ?? false) ||
        t.author_username.toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      if (sortMode === "top") return b.upvotes_count - a.upvotes_count;
      if (sortMode === "new" || sortMode === "unanswered") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      const scoreA = a.upvotes_count * 2 + a.replies_count;
      const scoreB = b.upvotes_count * 2 + b.replies_count;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [threads, selectedTopic, selectedCategory, selectedStatus, sortMode, searchQuery]);

  async function handleCreateThread(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    const title = newTitle.trim();
    const body = newBody.trim();
    if (!title || !body) {
      setSubmitError("Please provide both a title and details for your thread.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    const { data, error } = await supabase
      .from("forum_threads")
      .insert({
        author_id: user.id,
        project_id: newProjectId || null,
        title,
        body,
        category: newCategory,
        status: "open",
      })
      .select("id, project_id, author_id, title, body, category, status, is_pinned, upvotes_count, replies_count, created_at, updated_at")
      .single();
    if (error || !data) {
      setSubmitError(error?.message || "Could not create thread.");
      setSubmitting(false);
      return;
    }
    const matchedProject = projects.find((p) => p.id === data.project_id) ?? null;
    const created: ForumThreadItem = {
      id: data.id,
      project_id: data.project_id,
      author_id: data.author_id,
      title: data.title,
      body: data.body,
      category: data.category as ThreadCategory,
      status: data.status as ThreadStatus,
      is_pinned: Boolean(data.is_pinned),
      upvotes_count: Number(data.upvotes_count) || 0,
      replies_count: Number(data.replies_count) || 0,
      created_at: data.created_at,
      updated_at: data.updated_at,
      author_username: profile?.username?.trim() || user.email?.split("@")[0] || "member",
      project_name: matchedProject?.name ?? null,
      project_slug: matchedProject?.slug ?? null,
      user_vote: 0,
    };
    setThreads((prev) => [created, ...prev]);
    setNewTitle("");
    setNewBody("");
    setComposerOpen(false);
    setSubmitting(false);
    router.push(`/thread/${data.id}`);
  }

  async function handleVote(thread: ForumThreadItem) {
    if (!user) {
      router.push("/login");
      return;
    }
    if (votingId === thread.id) return;
    setVotingId(thread.id);
    const currentVote = thread.user_vote ?? 0;
    const nextVote = currentVote === 1 ? 0 : 1;
    const delta = nextVote - currentVote;
    setThreads((prev) =>
      prev.map((item) =>
        item.id === thread.id
          ? { ...item, user_vote: nextVote, upvotes_count: item.upvotes_count + delta }
          : item
      )
    );
    const res =
      nextVote === 0
        ? await supabase.from("forum_votes").delete().eq("user_id", user.id).eq("thread_id", thread.id)
        : await supabase.from("forum_votes").upsert({ user_id: user.id, thread_id: thread.id, value: 1 }, { onConflict: "user_id,thread_id" });
    if (res.error) {
      setThreads((prev) =>
        prev.map((item) =>
          item.id === thread.id
            ? { ...item, user_vote: currentVote, upvotes_count: item.upvotes_count - delta }
            : item
        )
      );
    }
    setVotingId(null);
  }

  async function handleToggleSubscribe(projectId: string) {
    if (!user) {
      router.push("/login");
      return;
    }
    if (subBusyId === projectId) return;
    setSubBusyId(projectId);
    const isSub = subscribedIds.includes(projectId);
    const res = isSub
      ? await supabase.from("topic_subscriptions").delete().eq("user_id", user.id).eq("project_id", projectId)
      : await supabase.from("topic_subscriptions").insert({ user_id: user.id, project_id: projectId });
    if (!res.error) {
      setSubscribedIds((prev) => (isSub ? prev.filter((id) => id !== projectId) : [...prev, projectId]));
    }
    setSubBusyId(null);
  }

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center pb-24 overflow-x-hidden">
      <div className="mt-24 px-4 w-[75%] portrait:w-full flex flex-col gap-6">
        <header className="relative rounded-xl border border-solid border-(--borders) shadow-(--drop) bg-(--surface-card) overflow-hidden">
          <div className="relative h-36 sm:h-44 w-full overflow-hidden border-b border-(--borders-soft)">
            <Image
              className={`${theme === "dark" ? "" : "invert"} w-full h-full object-cover opacity-20`}
              src="/contoour.png"
              alt="Help Portal Forum banner"
              width={1200}
              height={320}
              priority
            />
            <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end gap-1.5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-(--foreground-3)">
                <Link href="/forum" className="hover:text-(--foreground)">
                  Forum
                </Link>
                <span>/</span>
                <span>{activeProject ? activeProject.name : "All Topics"}</span>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-(--foreground)">
                    {activeProject ? `${activeProject.name} Support` : "Help Forum"}
                  </h1>
                  <p className="mt-1 text-sm text-(--foreground-2)">
                    {activeProject?.description || "Ask questions, report bugs, and share solutions for registered open-source and commercial projects."}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {user && activeProject && (
                    <>
                      <button
                        type="button"
                        disabled={subBusyId === activeProject.id}
                        onClick={() => handleToggleSubscribe(activeProject.id)}
                        className={`px-5 h-10 flex items-center justify-center text-xs font-semibold rounded-full border transition cursor-pointer ${
                          subscribedIds.includes(activeProject.id)
                            ? "border-(--borders) bg-(--foreground) text-(--background)"
                            : "border-(--borders-soft) bg-(--background) text-(--foreground-2) hover:text-(--foreground)"
                        }`}
                      >
                        {subscribedIds.includes(activeProject.id) ? "Subscribed" : "Subscribe"}
                      </button>

                      <Link
                        href={`/help/${activeProject.slug}`}
                        className="relative px-5 h-10 flex items-center justify-center text-xs font-medium text-(--foreground-2) bg-(--background) border border-solid border-(--borders-soft) rounded-full overflow-hidden hoverable"
                      >
                        Read Docs
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        router.push("/login");
                        return;
                      }
                      setComposerOpen((prev) => !prev);
                    }}
                    className="relative px-5 h-10 flex items-center justify-center text-xs font-semibold text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full overflow-hidden hoverable cursor-pointer"
                  >
                    {composerOpen ? "Close" : "+ New Thread"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-(--foreground) text-(--background)"
                        : "text-(--foreground-2) hover:bg-(--surface-hover)"
                    }`}
                  >
                    {cat === "all" ? "All" : CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter threads..."
                className="h-9 px-3.5 rounded-full bg-(--background) border border-(--borders-soft) text-xs text-(--foreground) placeholder:text-(--foreground-3) focus:outline-none focus:border-(--accent-strong)"
              />
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as "all" | ThreadStatus)}
                aria-label="Filter by status"
                className="h-9 px-3 rounded-full bg-(--background) border border-(--borders-soft) text-xs text-(--foreground) focus:outline-none"
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="solved">Solved</option>
                <option value="closed">Closed</option>
              </select>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Sort threads"
                className="h-9 px-3 rounded-full bg-(--background) border border-(--borders-soft) text-xs text-(--foreground) focus:outline-none"
              >
                <option value="hot">Sort: Hot</option>
                <option value="new">Sort: Newest</option>
                <option value="top">Sort: Most Voted</option>
                <option value="unanswered">Sort: Unanswered</option>
              </select>
            </div>
          </div>
        </header>

        {composerOpen && user && (
          <form onSubmit={handleCreateThread} className="p-6 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-(--foreground)">
                Create New Thread
              </h2>
              <span className="text-xs font-mono text-(--foreground-3)">
                Posted by {profile?.username || user.email?.split("@")[0]}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-(--foreground-2)">
                  Project / Topic
                </label>
                <select
                  value={newProjectId}
                  onChange={(e) => setNewProjectId(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                >
                  <option value="">General</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} ({getProjectTypeLabel(project.project_type)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-(--foreground-2)">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ThreadCategory)}
                  className="h-10 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                >
                  <option value="support">Support Question</option>
                  <option value="bug">Bug Report</option>
                  <option value="feature">Feature Request</option>
                  <option value="discussion">General Discussion</option>
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-(--foreground-2)">
                Title
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Summarize the issue, version, or question..."
                required
                className="h-11 px-4 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) placeholder:text-(--foreground-3) focus:outline-none focus:border-(--accent-strong)"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-(--foreground-2)">
                Details (reproduction steps, logs, or expected behavior)
              </label>
              <textarea
                rows={5}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Include project version, environment, and any error output. Wrap code or logs in triple backticks ```."
                required
                className="p-4 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) placeholder:text-(--foreground-3) focus:outline-none focus:border-(--accent-strong) resize-y"
              />
            </div>
            {submitError && <p className="text-xs font-medium text-(--danger)">{submitError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-5 h-10 rounded-full text-xs font-medium text-(--foreground-2) border border-(--borders-soft) hover:text-(--foreground) cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="relative px-6 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Posting..." : "Post Thread"}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 items-start">
          <div className="flex flex-col gap-3">
            {!schemaReady && (
              <div className="p-5 rounded-xl border border-(--warning) bg-(--warning-soft) text-sm text-(--foreground)">
                <p className="font-semibold">Forum tables not found in Supabase.</p>
              </div>
            )}

            {visibleThreads.length === 0 ? (
              <div className="p-10 text-center flex flex-col items-center gap-3 bg-(--surface-card) border border-(--borders) rounded-xl shadow-(--drop)">
                <p className="text-base font-semibold text-(--foreground)">
                  No matching support threads found.
                </p>
                <p className="text-xs text-(--foreground-3)">
                  Try clearing filters or open a new thread to get help from the team.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTopic("all");
                    setSelectedCategory("all");
                    setSelectedStatus("all");
                    setSearchQuery("");
                  }}
                  className="px-4 py-1.5 rounded-full text-xs font-medium border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground) cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              visibleThreads.map((thread) => {
                const voted = thread.user_vote === 1;
                return (
                  <article
                    key={thread.id}
                    className="flex bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) hover:-translate-0.5 hover:shadow-(--drop-h) transition duration-150 overflow-hidden"
                  >
                    <div className="w-14 shrink-0 py-4 flex flex-col items-center gap-1 border-r border-(--borders-soft) bg-(--background)">
                      <button
                        type="button"
                        onClick={() => handleVote(thread)}
                        disabled={votingId === thread.id}
                        aria-label="Upvote thread"
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold transition cursor-pointer ${
                          voted
                            ? "bg-(--accent-soft) text-(--accent-strong)"
                            : "text-(--foreground-3) hover:bg-(--surface-hover) hover:text-(--foreground)"
                        }`}
                      >
                        ▲
                      </button>
                      <span className={`text-xs font-mono font-semibold ${voted ? "text-(--accent-strong)" : "text-(--foreground-2)"}`}>
                        {thread.upvotes_count}
                      </span>
                    </div>

                    <div className="flex-1 p-4 sm:p-5 flex flex-col gap-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-(--foreground-3)">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                          {thread.project_name ?? "General"}
                        </span>
                        <span>•</span>
                        <span>Posted by {thread.author_username}</span>
                        <span>•</span>
                        <span>{formatRelativeTime(thread.created_at)}</span>

                        {thread.is_pinned && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-(--accent-soft) text-(--accent-strong)">
                            Pinned
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            thread.status === "solved"
                              ? "bg-(--success-soft) text-(--success)"
                              : thread.status === "closed"
                                ? "bg-(--background-2) text-(--foreground-3)"
                                : "bg-(--warning-soft) text-(--warning)"
                          }`}
                        >
                          {STATUS_LABELS[thread.status]}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium border border-(--borders-soft) text-(--foreground-2)">
                          {CATEGORY_LABELS[thread.category]}
                        </span>
                      </div>

                      <Link
                        href={`/thread/${thread.id}`}
                        className="text-lg font-semibold tracking-tight text-(--foreground) hover:text-(--accent-strong) transition"
                      >
                        {thread.title}
                      </Link>

                      <p className="text-sm text-(--foreground-2) line-clamp-2 leading-relaxed">
                        {thread.body}
                      </p>

                      <div className="pt-1 flex items-center gap-4 text-xs text-(--foreground-3)">
                        <Link href={`/thread/${thread.id}`} className="font-medium hover:text-(--foreground)">
                          {thread.replies_count} {thread.replies_count === 1 ? "reply" : "replies"}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          <aside className="flex flex-col gap-5">
            <div className="p-5 flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <h2 className="text-sm font-semibold text-(--foreground)">
                Filter by Topic
              </h2>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedTopic("all")}
                  className={`px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                    selectedTopic === "all"
                      ? "bg-(--foreground) text-(--background)"
                      : "text-(--foreground-2) hover:bg-(--surface-hover)"
                  }`}
                >
                  <span>All Topics</span>
                  <span className="font-mono">{threads.length}</span>
                </button>
                {projects.map((project) => {
                  const count = threads.filter((t) => t.project_slug === project.slug).length;
                  const active = selectedTopic === project.slug;
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => setSelectedTopic(project.slug)}
                      className={`px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                        active
                          ? "bg-(--foreground) text-(--background)"
                          : "text-(--foreground-2) hover:bg-(--surface-hover)"
                      }`}
                    >
                      <span className="truncate">{project.name}</span>
                      <span className="font-mono shrink-0">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-5 flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <h2 className="text-sm font-semibold text-(--foreground)">
                Support Guidelines
              </h2>
              <ul className="text-xs leading-relaxed text-(--foreground-2) flex flex-col gap-2">
                <li>1. Check project documentation first for quick setup fixes.</li>
                <li>2. Tag your thread with the exact project topic.</li>
                <li>3. Share logs, OS, and version numbers for bug reports.</li>
                <li>4. Mark the working reply as the accepted solution.</li>
              </ul>
              <Link href="/help" className="pt-1 text-xs font-semibold text-(--accent-strong) hover:underline">
                Open Documentation →
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}