"use client";
import { useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/client";
import { CATEGORY_LABELS, STATUS_LABELS, formatRelativeTime, getProjectTypeLabel, type ForumReplyItem, type ForumThreadItem, type ProjectItem, type ThreadStatus } from "@/utils/lib/portal";

type Profile = { username: string | null };
type Props = {
  user: User | null;
  viewerProfile: Profile | null;
  isStaff: boolean;
  project: ProjectItem | null;
  initialThread: ForumThreadItem;
  initialReplies: ForumReplyItem[];
};

function FormattedBody({ text }: { text: string }) {
  const parts = text.split(/(```[\s\S]*?```)/g);
  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed text-(--foreground-2)">
      {parts.map((part, idx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const code = part.replace(/^```[^\n]*\n?/, "").replace(/```$/, "");
          return (
            <pre key={idx} className="p-4 rounded-lg bg-(--background) border border-(--borders-soft) font-mono text-xs text-(--foreground) overflow-x-auto">
              <code>{code}</code>
            </pre>
          );
        }
        return part
          .split(/\n{2,}/)
          .filter((p) => p.trim().length > 0)
          .map((paragraph, pIdx) => (
            <p key={`${idx}-${pIdx}`} className="whitespace-pre-wrap">
              {paragraph}
            </p>
          ));
      })}
    </div>
  );
}

export default function Threads({ user, viewerProfile, isStaff, project, initialThread, initialReplies }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [thread, setThread] = useState<ForumThreadItem>(initialThread);
  const [replies, setReplies] = useState<ForumReplyItem[]>(initialReplies);
  const [replyBody, setReplyBody] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const canModerate = Boolean(user && (user.id === thread.author_id || isStaff));
  const acceptedSolution = replies.find((r) => r.is_solution) ?? null;
  const topLevelReplies = useMemo(() => replies.filter((r) => !r.parent_id), [replies]);
  const childrenByParent = useMemo(() => {
    const map = new Map<string, ForumReplyItem[]>();
    for (const r of replies) {
      if (r.parent_id) {
        const list = map.get(r.parent_id) ?? [];
        list.push(r);
        map.set(r.parent_id, list);
      }
    }
    return map;
  }, [replies]);

  async function toggleThreadVote() {
    if (!user) {
      router.push("/login");
      return;
    }
    if (busyAction === "thread-vote") return;
    setBusyAction("thread-vote");
    const currentVote = thread.user_vote ?? 0;
    const nextVote = currentVote === 1 ? 0 : 1;
    const delta = nextVote - currentVote;
    setThread((prev) => ({ ...prev, user_vote: nextVote, upvotes_count: prev.upvotes_count + delta }));
    const res =
      nextVote === 0
        ? await supabase.from("forum_votes").delete().eq("user_id", user.id).eq("thread_id", thread.id)
        : await supabase.from("forum_votes").upsert({ user_id: user.id, thread_id: thread.id, value: 1 }, { onConflict: "user_id,thread_id" });
    if (res.error) {
      setThread((prev) => ({ ...prev, user_vote: currentVote, upvotes_count: prev.upvotes_count - delta }));
    }
    setBusyAction(null);
  }

  async function toggleReplyVote(reply: ForumReplyItem) {
    if (!user) {
      router.push("/login");
      return;
    }
    if (busyAction === `vote-${reply.id}`) return;
    setBusyAction(`vote-${reply.id}`);
    const currentVote = reply.user_vote ?? 0;
    const nextVote = currentVote === 1 ? 0 : 1;
    const delta = nextVote - currentVote;
    setReplies((prev) =>
      prev.map((item) =>
        item.id === reply.id ? { ...item, user_vote: nextVote, upvotes_count: item.upvotes_count + delta } : item
      )
    );
    const res =
      nextVote === 0
        ? await supabase.from("forum_votes").delete().eq("user_id", user.id).eq("reply_id", reply.id)
        : await supabase.from("forum_votes").upsert({ user_id: user.id, reply_id: reply.id, value: 1 }, { onConflict: "user_id,reply_id" });
    if (res.error) {
      setReplies((prev) =>
        prev.map((item) =>
          item.id === reply.id ? { ...item, user_vote: currentVote, upvotes_count: item.upvotes_count - delta } : item
        )
      );
    }
    setBusyAction(null);
  }

  async function handleStatusChange(nextStatus: ThreadStatus) {
    if (!canModerate) return;
    setBusyAction("status");
    const { error } = await supabase
      .from("forum_threads")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", thread.id);
    if (!error) {
      setThread((prev) => ({ ...prev, status: nextStatus }));
    }
    setBusyAction(null);
  }

  async function handleMarkSolution(reply: ForumReplyItem) {
    if (!canModerate) return;
    setBusyAction(`sol-${reply.id}`);
    const nextValue = !reply.is_solution;
    const { error } = await supabase
      .from("forum_replies")
      .update({ is_solution: nextValue })
      .eq("id", reply.id);
    if (!error) {
      setReplies((prev) =>
        prev.map((item) => (item.id === reply.id ? { ...item, is_solution: nextValue } : item))
      );
      if (nextValue && thread.status !== "solved") {
        await handleStatusChange("solved");
      }
    }
    setBusyAction(null);
  }

  async function handleDeleteThread() {
    if (!canModerate) return;
    setBusyAction("delete");
    const { error } = await supabase.from("forum_threads").delete().eq("id", thread.id);
    if (!error) {
      router.push("/forum");
    } else {
      setBusyAction(null);
    }
  }

  async function handleReplySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    const content = replyBody.trim();
    if (!content) return;
    setSubmitting(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from("forum_replies")
      .insert({ thread_id: thread.id, parent_id: replyToId, author_id: user.id, body: content })
      .select("id, thread_id, parent_id, author_id, body, is_solution, upvotes_count, created_at, updated_at")
      .single();
    if (error || !data) {
      setErrorMsg(error?.message || "Failed to post reply.");
      setSubmitting(false);
      return;
    }
    const added: ForumReplyItem = {
      id: data.id,
      thread_id: data.thread_id,
      parent_id: data.parent_id ?? null,
      author_id: data.author_id,
      body: data.body,
      is_solution: Boolean(data.is_solution),
      upvotes_count: Number(data.upvotes_count) || 0,
      created_at: data.created_at,
      updated_at: data.updated_at,
      author_username: viewerProfile?.username?.trim() || user.email?.split("@")[0] || "member",
      user_vote: 0,
    };
    setReplies((prev) => [...prev, added]);
    setThread((prev) => ({ ...prev, replies_count: prev.replies_count + 1 }));
    setReplyBody("");
    setReplyToId(null);
    setSubmitting(false);
  }

  const replyToTarget = replies.find((r) => r.id === replyToId) ?? null;
  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center pb-24 overflow-x-hidden">
      <div className="mt-24 px-4 w-[75%] portrait:w-full flex flex-col gap-6">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-(--foreground-3)">
          <Link href="/forum" className="hover:text-(--foreground)">
            Forum
          </Link>
          {project ? (
            <>
              <span>/</span>
              <Link href={`/forum?topic=${project.slug}`} className="hover:text-(--foreground)">
                {project.name}
              </Link>
            </>
          ) : (
            <>
              <span>/</span>
              <Link href={`/forum`} className="hover:text-(--foreground)">
                General
              </Link>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[2.2fr_1fr] gap-6 items-start">
          <div className="flex flex-col gap-6 min-w-0">
            <article className="flex bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) overflow-hidden">
              <div className="w-16 shrink-0 py-6 flex flex-col items-center gap-1 border-r border-(--borders-soft) bg-(--background)">
                <button
                  type="button"
                  onClick={toggleThreadVote}
                  disabled={busyAction === "thread-vote"}
                  aria-label="Upvote thread"
                  className={`w-9 h-9 rounded-lg flex items-center justify-center text-base font-bold transition cursor-pointer ${
                    thread.user_vote === 1
                      ? "bg-(--accent-soft) text-(--accent-strong)"
                      : "text-(--foreground-3) hover:bg-(--surface-hover) hover:text-(--foreground)"
                  }`}
                >
                  ▲
                </button>
                <span className={`text-sm font-mono font-semibold ${thread.user_vote === 1 ? "text-(--accent-strong)" : "text-(--foreground-2)"}`}>
                  {thread.upvotes_count}
                </span>
              </div>

              <div className="flex-1 p-6 flex flex-col gap-4 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-(--foreground-3)">
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                    {thread.project_name ?? "General"}
                  </span>
                  <span>•</span>
                  <span>Posted by {thread.author_username}</span>
                  <span>•</span>
                  <span>{formatRelativeTime(thread.created_at)}</span>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      thread.status === "solved"
                        ? "bg-(--success-soft) text-(--success)"
                        : thread.status === "closed"
                          ? "bg-(--background-2) text-(--foreground-3)"
                          : "bg-(--warning-soft) text-(--warning)"
                    }`}
                  >
                    {STATUS_LABELS[thread.status]}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border border-(--borders-soft) text-(--foreground-2)">
                    {CATEGORY_LABELS[thread.category]}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-(--foreground)">
                  {thread.title}
                </h1>

                <FormattedBody text={thread.body} />

                {canModerate && (
                  <div className="pt-4 mt-2 border-t border-(--borders-soft) flex flex-wrap items-center gap-2">
                    {thread.status !== "solved" ? (
                      <button
                        type="button"
                        onClick={() => handleStatusChange("solved")}
                        disabled={busyAction === "status"}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-(--success-soft) text-(--success) hover:opacity-90 cursor-pointer"
                      >
                        Mark as Solved
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusChange("open")}
                        disabled={busyAction === "status"}
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground) cursor-pointer"
                      >
                        Reopen Thread
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleDeleteThread}
                      disabled={busyAction === "delete"}
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-(--danger-soft) text-(--danger) hover:opacity-90 cursor-pointer"
                    >
                      Delete Thread
                    </button>
                  </div>
                )}
              </div>
            </article>

            {acceptedSolution && (
              <div className="p-5 flex flex-col gap-2 rounded-xl border border-(--success) bg-(--success-soft)">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold uppercase tracking-wider text-(--success)">
                    ✓ Accepted Solution
                  </span>
                  <span className="text-(--foreground-2)">
                    Posted by {acceptedSolution.author_username}
                  </span>
                </div>
                <FormattedBody text={acceptedSolution.body} />
              </div>
            )}

            <section className="p-6 flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <h2 className="text-base font-semibold text-(--foreground)">
                {replyToTarget ? `Replying to ${replyToTarget.author_username}` : "Add a Reply"}
              </h2>

              {user ? (
                <form onSubmit={handleReplySubmit} className="flex flex-col gap-3">
                  <textarea
                    rows={4}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Share a fix, workaround, or follow-up question..."
                    required
                    className="p-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) placeholder:text-(--foreground-3) focus:outline-none focus:border-(--accent-strong) resize-y"
                  />
                  {errorMsg && <p className="text-xs font-medium text-(--danger)">{errorMsg}</p>}
                  <div className="flex items-center gap-2">
                    <span className="mr-auto text-xs font-mono text-(--foreground-3)">
                      {viewerProfile?.username || user.email?.split("@")[0]}
                    </span>
                    {replyToTarget && (
                      <button
                        type="button"
                        onClick={() => setReplyToId(null)}
                        className="relative px-6 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hover:text-red-500 hover:border-red-500 cursor-pointer disabled:opacity-50"
                      >
                        Cancel nested reply
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="relative px-6 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? "Posting..." : "Post Reply"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <p className="text-sm text-(--foreground-2)">
                    Sign in to reply or vote on the replies.
                  </p>
                  <Link
                    href="/login"
                    className="relative px-5 h-10 flex items-center justify-center rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable"
                  >
                    Sign in
                  </Link>
                </div>
              )}
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-mono uppercase tracking-[0.16em] text-(--foreground-3)">
                {replies.length} {replies.length === 1 ? "Reply" : "Replies"}
              </h2>

              {topLevelReplies.length === 0 ? (
                <div className="p-8 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
                  No replies yet. Be the first to reply!
                </div>
              ) : (
                topLevelReplies.map((reply) => {
                  const childReplies = childrenByParent.get(reply.id) ?? [];
                  return (
                    <div
                      key={reply.id}
                      className={`p-5 flex flex-col gap-3 bg-(--surface-card) border rounded-xl ${
                        reply.is_solution ? "border-(--success)" : "border-(--borders-soft)"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-(--foreground-3)">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-(--foreground)">
                            {reply.author_username}
                          </span>
                          {reply.author_id === thread.author_id && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-(--accent-soft) text-(--accent-strong)">
                              OP
                            </span>
                          )}
                          {reply.is_solution && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-(--success-soft) text-(--success)">
                              Solution
                            </span>
                          )}
                          <span>•</span>
                          <span>{formatRelativeTime(reply.created_at)}</span>
                        </div>
                      </div>

                      <FormattedBody text={reply.body} />

                      <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleReplyVote(reply)}
                          disabled={busyAction === `vote-${reply.id}`}
                          className={`px-2.5 py-1 rounded-full font-mono transition cursor-pointer ${
                            reply.user_vote === 1
                              ? "bg-(--accent-soft) text-(--accent-strong)"
                              : "text-(--foreground-3) hover:bg-(--surface-hover) hover:text-(--foreground)"
                          }`}
                        >
                          ▲ {reply.upvotes_count}
                        </button>
                        {user && (
                          <button
                            type="button"
                            onClick={() => setReplyToId(reply.id)}
                            className="text-(--foreground-3) hover:text-(--foreground) cursor-pointer"
                          >
                            Reply
                          </button>
                        )}
                        {canModerate && (
                          <button
                            type="button"
                            onClick={() => handleMarkSolution(reply)}
                            disabled={busyAction === `sol-${reply.id}`}
                            className="text-(--success) hover:underline cursor-pointer"
                          >
                            {reply.is_solution ? "Unmark solution" : "Mark as solution"}
                          </button>
                        )}
                      </div>

                      {childReplies.length > 0 && (
                        <div className="mt-2 pl-4 border-l-2 border-(--borders-soft) flex flex-col gap-3">
                          {childReplies.map((child) => (
                            <div key={child.id} className="flex flex-col gap-1.5">
                              <div className="flex items-center gap-2 text-xs text-(--foreground-3)">
                                <span className="font-semibold text-(--foreground)">
                                  {child.author_username}
                                </span>
                                {child.author_id === thread.author_id && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-(--accent-soft) text-(--accent-strong)">
                                    OP
                                  </span>
                                )}
                                <span>•</span>
                                <span>{formatRelativeTime(child.created_at)}</span>
                              </div>
                              <FormattedBody text={child.body} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </section>
          </div>

          <aside className="flex flex-col gap-5">
            <div className="p-6 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <span className="text-xs font-mono uppercase tracking-[0.16em] text-(--foreground-3)">
                {project ? "Project related to the thread" : "General topic"}
              </span>
              <h2 className="text-xl font-semibold text-(--foreground)">
                {project ? project.name : "General discussion"}
              </h2>
              <p className="text-xs leading-relaxed text-(--foreground-2)">
                {project?.description || " "}
              </p>
              {project && (
                <span className="w-fit px-2.5 py-1 rounded-full text-xs font-mono border border-(--borders-soft) text-(--foreground-2)">
                  {getProjectTypeLabel(project.project_type)}
                </span>
              )}
              <div className="flex flex-col gap-2 pt-1">
                {project ? (
                  <>
                    <Link
                      href={`/help/${project.slug}`}
                      className="relative w-full h-10 flex items-center justify-center text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) rounded-full overflow-hidden hoverable"
                    >
                      Open Documentation
                    </Link>
                    <Link
                      href={`/forum?topic=${project.slug}`}
                      className="relative w-full h-10 flex items-center justify-center text-xs font-medium text-(--foreground-2) bg-(--background) border border-(--borders-soft) rounded-full overflow-hidden hoverable"
                    >
                      More threads related
                    </Link>
                    {project.repo_url && (
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-center text-xs text-(--foreground-3) hover:text-(--foreground) pt-1"
                      >
                        View repository ↗
                      </a>
                    )}
                  </>
                ) : (
                  <Link
                    href="/help"
                    className="relative w-full h-10 flex items-center justify-center text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) rounded-full overflow-hidden hoverable"
                  >
                    Browse All Documentation
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
