"use client";
import { useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Fades from "@/components/FadeIn";
import { createClient } from "@/utils/lib/supabase/client";
import { CATEGORY_LABELS, STATUS_LABELS, formatRelativeTime, getProjectTypeLabel, type ForumThreadItem, type ProjectItem } from "@/utils/lib/portal";

type SortMode = "hot" | "new" | "top" | "solved";
type Props = {
  user: User | null;
  projects: ProjectItem[];
  initialThreads: ForumThreadItem[];
  docCountByProject: Record<string, number>;
  schemaReady: boolean;
};

export default function PortalUI({ user, projects, initialThreads, docCountByProject, schemaReady }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [threads, setThreads] = useState<ForumThreadItem[]>(initialThreads);
  const [sortMode, setSortMode] = useState<SortMode>("hot");
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [votingId, setVotingId] = useState<string | null>(null);
  const visibleThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = threads.filter((t) => {
      if (selectedTopic !== "all" && t.project_slug !== selectedTopic) {
        return false;
      }
      if (sortMode === "solved" && t.status !== "solved") {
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
      if (sortMode === "new" || sortMode === "solved") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      const scoreA = a.upvotes_count * 2 + a.replies_count;
      const scoreB = b.upvotes_count * 2 + b.replies_count;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [threads, selectedTopic, sortMode, searchQuery]);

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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/forum?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/forum");
    }
  }

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-12 pb-24 overflow-x-hidden">
      <section className="mt-[12vh] px-4 w-[75%] portrait:w-full flex portrait:flex-col items-center justify-between gap-10">
        <div className="max-w-[60%] portrait:max-w-full flex flex-col gap-5">
          <Fades>
            <h1 className="text-7xl portrait:text-5xl font-semibold leading-tight tracking-tight text-(--foreground)">
              Help Portal
            </h1>
          </Fades>
          <Fades delay={120}>
            <p className="max-w-xl text-lg font-medium leading-relaxed text-(--foreground-2)">
              Community discussions, issue tracking, and official documentation for registered open-source and commercial projects.
            </p>
          </Fades>
          <Fades delay={180}>
            <form onSubmit={handleSearchSubmit} className="mt-1 flex w-full max-w-xl items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search threads, error codes, or topics..."
                className="w-full h-12 px-5 rounded-full bg-(--surface-card) border border-solid border-(--borders) text-sm text-(--foreground) placeholder:text-(--foreground-3) focus:outline-none focus:border-(--accent-strong)"
              />
              <button
                type="submit"
                className="relative px-6 h-12 shrink-0 flex items-center justify-center text-sm font-medium text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full overflow-hidden hoverable cursor-pointer"
              >
                Search
              </button>
            </form>
          </Fades>
          <Fades delay={220}>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={user ? "/forum?new=1" : "/login"}
                className="relative px-6 h-11 flex items-center justify-center text-sm font-medium text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full shadow-(--drop) hover:-translate-0.5 hover:shadow-(--drop-h) transition duration-150 overflow-hidden hoverable"
              >
                + Ask Support
              </Link>
              <Link
                href="/forum"
                className="relative px-6 h-11 flex items-center justify-center text-sm font-medium text-(--foreground-2) bg-(--background) border border-solid border-(--borders-soft) rounded-full overflow-hidden hoverable"
              >
                Browse Forum
              </Link>
              <Link
                href="/help"
                className="relative px-6 h-11 flex items-center justify-center text-sm font-medium text-(--foreground-2) bg-(--background) border border-solid border-(--borders-soft) rounded-full overflow-hidden hoverable"
              >
                Documentation
              </Link>
            </div>
          </Fades>
        </div>
      </section>

      <section className="px-4 w-[75%] portrait:w-full grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8 items-start">
        <div className="flex flex-col gap-4">
          <div className="p-3 flex flex-wrap items-center justify-between gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["hot", "new", "top", "solved"] as SortMode[]).map((mode) => {
                const active = sortMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSortMode(mode)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition cursor-pointer ${
                      active
                        ? "bg-(--foreground) text-(--background)"
                        : "text-(--foreground-2) hover:bg-(--surface-hover)"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTopic("all")}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                  selectedTopic === "all"
                    ? "border-(--borders) bg-(--background) text-(--foreground)"
                    : "border-transparent text-(--foreground-3) hover:text-(--foreground)"
                }`}
              >
                All topics
              </button>
              {projects.slice(0, 5).map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setSelectedTopic(project.slug)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                    selectedTopic === project.slug
                      ? "border-(--borders) bg-(--background) text-(--foreground)"
                      : "border-transparent text-(--foreground-3) hover:text-(--foreground)"
                  }`}
                >
                  {project.name}
                </button>
              ))}
            </div>
          </div>

          {!schemaReady && (
            <div className="p-5 rounded-xl border border-(--warning) bg-(--warning-soft) text-sm text-(--foreground)">
              <p className="font-semibold">Help Portal tables are not initialized yet.</p>
            </div>
          )}

          {visibleThreads.length === 0 ? (
            <div className="p-10 flex flex-col items-center justify-center text-center gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <p className="text-lg font-semibold text-(--foreground)">
                No threads match this view yet.
              </p>
              <p className="max-w-md text-sm text-(--foreground-3)">
                Start the first discussion, report an issue, or check official documentation of the specific project.
              </p>
            </div>
          ) : (
            visibleThreads.map((thread) => {
              const voted = thread.user_vote === 1;
              return (
                <article
                  key={thread.id}
                  className="flex bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) hover:-translate-0.5 hover:shadow-(--drop-h) transition duration-150 overflow-hidden"
                >
                  <div className="w-14 shrink-0 py-4 flex flex-col items-center justify-start gap-1 border-r border-(--borders-soft) bg-(--background)">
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
                      {thread.project_slug && thread.project_name ? (
                        <Link
                          href={`/forum?topic=${thread.project_slug}`}
                          className="px-2 py-0.5 rounded-full text-xs font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground) hover:border-(--borders)"
                        >
                          {thread.project_name}
                        </Link>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                          General
                        </span>
                      )}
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
                      className="text-lg sm:text-xl font-semibold tracking-tight text-(--foreground) hover:text-(--accent-strong) transition line-clamp-2"
                    >
                      {thread.title}
                    </Link>

                    <p className="text-sm text-(--foreground-2) line-clamp-2 leading-relaxed">
                      {thread.body}
                    </p>

                    <div className="pt-1 flex items-center gap-4 text-xs text-(--foreground-3)">
                      <Link href={`/thread/${thread.id}`} className="font-medium hover:text-(--foreground) transition">
                        {thread.replies_count} {thread.replies_count === 1 ? "reply" : "replies"}
                      </Link>
                      {thread.project_slug && (
                        <Link href={`/help/${thread.project_slug}`} className="hover:text-(--foreground) transition">
                          Project docs →
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <aside className="flex flex-col gap-6">
          <div className="p-6 flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
            <h2 className="text-xl font-semibold text-(--foreground)">
              Have a question or bug?
            </h2>
            <p className="text-sm leading-relaxed text-(--foreground-2)">
              Open a thread tagged to a project topic so maintainers and the community can troubleshoot and mark a verified solution.
            </p>
          </div>

          <div className="p-6 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
            <h2 className="text-base font-semibold text-(--foreground)">
              Topics
            </h2>
            {projects.length === 0 ? (
              <p className="text-xs text-(--foreground-3)">
                No enabled topics found in the database yet.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-(--borders-soft)">
                {projects.map((project) => (
                  <div key={project.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex flex-col">
                      <Link
                        href={`/forum?topic=${project.slug}`}
                        className="text-sm font-semibold text-(--foreground) hover:text-(--accent-strong) truncate"
                      >
                        {project.name}
                      </Link>
                      <span className="text-xs font-mono text-(--foreground-3) truncate">
                        {getProjectTypeLabel(project.project_type)}
                      </span>
                    </div>
                    <Link
                      href={`/help/${project.slug}`}
                      className="shrink-0 px-3 py-1 rounded-full text-xs font-medium border border-(--borders-soft) text-(--foreground-2) hover:border-(--borders) hover:text-(--foreground) transition"
                    >
                      Docs ({docCountByProject[project.id] ?? 0})
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}
