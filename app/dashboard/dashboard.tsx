"use client"
import { useMemo, useState } from "react";
import { User } from '@supabase/supabase-js';
import Link from "next/link";
import { createClient } from "@/utils/lib/supabase/client";
import { CATEGORY_LABELS, STATUS_LABELS, formatRelativeTime, type ForumThreadItem, type UserReplySummary } from "@/utils/lib/portal";
import { NOTIFICATION_LABELS, type NotificationItem } from "@/utils/lib/notifications";

type Profile = { username: string | null }
type Stat = { id: number; stat_name: string; stat_value: number }
type DashboardProps = {
  user: User;
  profile: Profile | null;
  stats: Stat[];
  dates: string | null;
  times: string | null;
  threads: ForumThreadItem[];
  replies: UserReplySummary[];
  initialNotifications: NotificationItem[];
}

export default function DashboardUI({ user, profile, stats, dates, times, threads, replies, initialNotifications }: DashboardProps) {
  const supabase = useMemo(()=> createClient(), []);
  const [tab, setTab] = useState<"threads" | "replies" | "inbox">("threads");
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const solvedCount = replies.filter((r) => r.is_solution).length;
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  async function markNotificationRead(id: string) {
    const {error} = await supabase.from("user_notifications").update({is_read: true}).eq("id", id);
    if (!error) {
      setNotifications((prev) => prev.map((n) => (n.id === id ? {...n, is_read: true} : n)));
    }
  }
  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-6 pb-24 overflow-x-hidden">
      <div className="mt-25 px-6 py-10 w-[75%] portrait:w-full flex flex-wrap items-end justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-(--foreground)">
            Hi, <span className="text-4xl font-semibold tracking-tight text-(--foreground)">{profile?.username ?? user.email}</span>
          </h2>
          <p className="text-base font-medium text-(--foreground-2)">
            Today is {dates} at {times}
          </p>
        </div>
        <Link
          href="/forum?new=1"
          className="relative px-5 h-10 flex items-center justify-center text-xs font-semibold text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full overflow-hidden hoverable"
        >
          + New Thread
        </Link>
      </div>

      <div className="w-[75%] portrait:w-full grid grid-cols-3 gap-4">
        <div className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
          <span className="text-3xl font-semibold text-(--foreground)">{threads.length}</span>
          <span className="text-xs font-mono text-(--foreground-3)">Threads posted</span>
        </div>
        <div className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
          <span className="text-3xl font-semibold text-(--foreground)">{replies.length}</span>
          <span className="text-xs font-mono text-(--foreground-3)">Replies posted</span>
        </div>
        <div className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
          <span className="text-3xl font-semibold text-(--success)">{solvedCount}</span>
          <span className="text-xs font-mono text-(--foreground-3)">Accepted solutions</span>
        </div>
      </div>

      {stats.length > 0 && (
        <div className="w-[75%] portrait:w-full grid grid-cols-2 sm:grid-cols-4 gap-4">
          {stats.map((element) => (
            <div key={element.id} className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders-soft) rounded-xl">
              <span className="text-2xl font-semibold text-(--foreground)">{element.stat_value}</span>
              <span className="text-xs font-mono text-(--foreground-3)">{element.stat_name}</span>
            </div>
          ))}
        </div>
      )}

      <section className="w-[75%] portrait:w-full flex flex-col gap-4">
        <div className="p-2 flex flex-wrap items-center gap-2 bg-(--surface-card) border border-solid border-(--borders) rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setTab("threads")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              tab === "threads" ? "bg-(--foreground) text-(--background)" : "text-(--foreground-2) hover:bg-(--surface-hover)"
            }`}
          >
            Your Threads ({threads.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("replies")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              tab === "replies" ? "bg-(--foreground) text-(--background)" : "text-(--foreground-2) hover:bg-(--surface-hover)"
            }`}
          >
            Your Replies ({replies.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("inbox")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              tab === "inbox" ? "bg-(--foreground) text-(--background)" : "text-(--foreground-2) hover:bg-(--surface-hover)"
            }`}
          >
            Inbox {unreadCount > 0 ? `(${unreadCount})` : ""}
          </button>
        </div>

        {tab === "threads" ? (
          threads.length === 0 ? (
            <div className="p-8 text-center bg-(--surface-card) border border-solid border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
              You haven&apos;t posted any forum threads yet.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {threads.map((thread) => (
                <Link
                  key={thread.id}
                  href={`/thread/${thread.id}`}
                  className="p-5 flex flex-col gap-2 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) hover:-translate-0.5 hover:shadow-(--drop-h) transition duration-150"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-(--foreground-3)">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                      {thread.project_name ?? "General"}
                    </span>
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
                    <span>•</span>
                    <span>{formatRelativeTime(thread.created_at)}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-(--foreground)">{thread.title}</h3>
                  <div className="flex items-center gap-4 text-xs font-mono text-(--foreground-3)">
                    <span>▲ {thread.upvotes_count}</span>
                    <span>{thread.replies_count} {thread.replies_count === 1 ? "reply" : "replies"}</span>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : tab === "replies" ? (
          replies.length === 0 ? (
            <div className="p-8 text-center bg-(--surface-card) border border-solid border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
              You haven&apos;t replied to any forum threads yet.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {replies.map((reply) => (
                <Link
                  key={reply.id}
                  href={`/thread/${reply.thread_id}`}
                  className="p-5 flex flex-col gap-2 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) hover:-translate-0.5 hover:shadow-(--drop-h) transition duration-150"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-(--foreground-3)">
                    <span className="font-semibold text-(--foreground)">{reply.thread_title}</span>
                    {reply.is_solution && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-(--success-soft) text-(--success)">
                        Solution
                      </span>
                    )}
                    <span>•</span>
                    <span>{formatRelativeTime(reply.created_at)}</span>
                  </div>
                  <p className="text-sm text-(--foreground-2) line-clamp-2">{reply.body}</p>
                  <span className="text-xs font-mono text-(--foreground-3)">▲ {reply.upvotes_count}</span>
                </Link>
              ))}
            </div>
          )
        ) : (
          <div className="flex flex-col gap-3">
            {notifications.length === 0 ? (
              <div className="p-8 text-center bg-(--surface-card) border border-solid border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-5 flex flex-col gap-1.5 bg-(--surface-card) border rounded-xl ${
                    n.is_read ? "border-(--borders-soft)" : "border-(--borders) shadow-(--drop)"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-(--foreground-3)">
                    <div className="flex items-center gap-2">
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-(--accent-strong)" />}
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                        {NOTIFICATION_LABELS[n.type]}
                      </span>
                      <span>•</span>
                      <span>{formatRelativeTime(n.created_at)}</span>
                    </div>
                    {!n.is_read && (
                      <button type="button" onClick={() => markNotificationRead(n.id)} className="text-(--accent-strong) hover:underline cursor-pointer">
                        Mark read
                      </button>
                    )}
                  </div>
                  {n.link ? (
                    <Link href={n.link} onClick={() => { if (!n.is_read) markNotificationRead(n.id); }} className="text-base font-semibold text-(--foreground) hover:text-(--accent-strong)">
                      {n.title}
                    </Link>
                  ) : (
                    <h3 className="text-base font-semibold text-(--foreground)">{n.title}</h3>
                  )}
                  {n.body && <p className="text-xs text-(--foreground-2) line-clamp-2">{n.body}</p>}
                </div>
              ))
            )}
            <div className="flex justify-end">
              <Link href="/inbox" className="text-xs font-semibold text-(--accent-strong) hover:underline">
                Open full inbox →
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
