"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/lib/supabase/client";
import { formatRelativeTime, type ProjectItem } from "@/utils/lib/portal";
import { NOTIFICATION_LABELS, type NotificationItem } from "@/utils/lib/notifications";

type FilterMode = "all"|"unread"|"announcement"|"updates";
type Props = {
  userId: string;
  initialNotifications: NotificationItem[];
  initialSubscribedIds: string[];
  projects: ProjectItem[];
};

export default function InboxUI({userId, initialNotifications, initialSubscribedIds, projects}:Props) {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState<NotificationItem[]>(initialNotifications);
  const [subscribedIds, setSubscribedIds] = useState<string[]>(initialSubscribedIds);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const unreadCount = items.filter((n) => !n.is_read).length;
  const visibleItems = useMemo(() => {
    return items.filter((n) => {
      if (filter === "unread") return !n.is_read;
      if (filter === "announcement") return n.type === "announcement";
      if (filter === "updates") return n.type === "project_created" || n.type === "doc_published";
      return true;
    });
  }, [items, filter]);

  async function markRead(id: string) {
    setBusyId("all");
    const {error} = await supabase.from("user_notifications").update({ is_read: true }).eq("id", id);
    if (!error) {
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    }
    setBusyId(null);
  }

  async function markAllRead() {
    if (unreadCount === 0) return;
    setBusyId("all");
    const {error} = await supabase.from("user_notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
    if (!error) {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
    setBusyId(null);
  }
  
  async function deleteNotification(id: string) {
    setBusyId(id);
    const {error} = await supabase.from("user_notifications").delete().eq("id", id);
    if (!error) {
      setItems((prev) => prev.filter((n) => n.id !== id));
    }
    setBusyId(null);
  }
  
  async function toggleSubscription(projectId: string) {
    setBusyId(`sub-${projectId}`);
    const isSub = subscribedIds.includes(projectId);
    const res = isSub
      ? await supabase.from("topic_subscriptions").delete().eq("user_id", userId).eq("project_id", projectId)
      : await supabase.from("topic_subscriptions").insert({ user_id: userId, project_id: projectId });
    if (!res.error) {
      setSubscribedIds((prev) => (isSub ? prev.filter((id) => id !== projectId) : [...prev, projectId]));
    }
    setBusyId(null);
  }

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-6 pb-24 overflow-x-hidden">
      <div className="mt-25 px-6 py-8 w-[75%] portrait:w-full flex flex-wrap items-end justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-(--foreground)">
            Inbox
          </h1>
          <p className="text-sm text-(--foreground-2)">
            {unreadCount > 0 ? `${unreadCount} unread notifications` : "You are all caught up."}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            disabled={busyId === "all"}
            onClick={markAllRead}
            className="relative px-5 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-solid border-(--borders) overflow-hidden hoverable cursor-pointer"
          >
            Mark all as read
          </button>
        )}
      </div>

      <section className="w-[75%] portrait:w-full grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 items-start">
        <div className="flex flex-col gap-4">
          <div className="p-2 flex flex-wrap items-center gap-1.5 bg-(--surface-card) border border-solid border-(--borders) rounded-lg w-fit">
            {(["all", "unread", "announcement", "updates"] as FilterMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilter(mode)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
                  filter === mode ? "bg-(--foreground) text-(--background)" : "text-(--foreground-2) hover:bg-(--surface-hover)"
                }`}
              >
                {mode === "updates" ? "Projects & Docs" : mode}
              </button>
            ))}
          </div>

          {visibleItems.length === 0 ? (
            <div className="p-10 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
              No notifications found.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {visibleItems.map((n) => (
                <div
                  key={n.id}
                  className={`p-5 flex flex-col gap-2 bg-(--surface-card) border rounded-xl transition ${
                    n.is_read ? "border-(--borders-soft)" : "border-(--borders) shadow-(--drop)"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-(--foreground-3)">
                    <div className="flex items-center gap-2">
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-(--accent-strong)" />}
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                        {NOTIFICATION_LABELS[n.type]}
                      </span>
                      <span>•</span>
                      <span>{formatRelativeTime(n.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {!n.is_read && (
                        <button type="button" disabled={busyId === n.id} onClick={() => markRead(n.id)} className="text-(--accent-strong) hover:underline cursor-pointer">
                          Mark read
                        </button>
                      )}
                      <button type="button" disabled={busyId === n.id} onClick={() => deleteNotification(n.id)} className="text-(--foreground-3) hover:text-(--danger) cursor-pointer">
                        Dismiss
                      </button>
                    </div>
                  </div>
                  {n.link ? (
                    <Link
                      href={n.link}
                      onClick={() => { if (!n.is_read) markRead(n.id); }}
                      className="text-base font-semibold text-(--foreground) hover:text-(--accent-strong) transition"
                    >
                      {n.title}
                    </Link>
                  ) : (
                    <h3 className="text-base font-semibold text-(--foreground)">{n.title}</h3>
                  )}
                  {n.body && <p className="text-xs text-(--foreground-2) leading-relaxed">{n.body}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="p-5 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-(--foreground)">Subscribed Topics</h2>
            <p className="text-xs text-(--foreground-3)">
              Subsribe to get notified when project owners post announcements or publish new docs.
            </p>
          </div>
          {projects.length === 0 ? (
            <p className="text-xs text-(--foreground-3)">No topics available yet.</p>
          ) : (
            <div className="flex flex-col divide-y divide-(--borders-soft)">
              {projects.map((p) => {
                const sub = subscribedIds.includes(p.id);
                return (
                  <div key={p.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <Link href={`/forum?topic=${p.slug}`} className="text-xs font-semibold text-(--foreground) hover:text-(--accent-strong) truncate">
                      {p.name}
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === `sub-${p.id}`}
                      onClick={() => toggleSubscription(p.id)}
                      className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                        sub
                          ? "border-(--borders) bg-(--foreground) text-(--background)"
                          : "border-(--borders-soft) text-(--foreground-2) hover:border-(--borders) hover:text-(--foreground)"
                      }`}
                    >
                      {sub ? "Subscribed" : "Subscribe"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}