"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import type { User } from "@supabase/supabase-js"
import { useSettings } from "@/components/settings_provider";
import { IconMask } from "@/components/IconMask";
import Link from "next/link";
import { createClient } from "@/utils/lib/supabase/client";
import { formatRelativeTime } from "@/utils/lib/portal";
import type { NotificationItem } from "@/utils/lib/notifications";

type NavProps = { user: User | null }

export default function PortalHeader({ user }: NavProps) {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;
  const supabase = useMemo(() => createClient(), []);
  const [recentNotifs, setRecentNotifs] = useState<NotificationItem[]>([]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
        .from("user_notifications")
        .select("id, user_id, organization_id, project_id, type, title, body, link, is_read, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5)
        .then(({data}) => {
            if (active && data) setRecentNotifs(data as NotificationItem[]);
        });
    return () => {active = false;};
  }, [user, supabase]);
  const unreadCount = recentNotifs.filter((n) => !n.is_read).length;
  return (
    <header className="fixed w-full flex backdrop-filter-[blur(10)] z-50">
        <div className="px-5 w-full flex items-center justify-between gap-1 bg-(--nav) z-52">
            <button
                className="px-3 aspect-square flex items-center justify-center text-(--foreground-2) font-bold border border-solid rounded-lg borders cursor-pointer"
                onClick={() => {
                    const sidenav = document.getElementById('sidenav');
                    if (sidenav) { sidenav.style.display = 'flex'; }
                }}
            >
            ☰
            </button>
            <Link
                href="/dashboard"
                className="mr-auto p-2 flex"
            >
                <Image
                    className={`${theme === "dark" ? "invert brightness-0" : ""} relative w-25 object-contain`}
                    src="/prsvlogocut.png"
                    loading="eager"
                    alt="prsv logo"
                    width={120}
                    height={60}
                />
            </Link>
            <div className="group relative py-3">
                <Link href="/inbox" className="relative block">
                    <IconMask src="/notifications-outline.svg" className="w-11 h-11 transition-colors fill-current stroke-current hover:shadow-xl" />
                    {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-(--accent-strong)" />
                    )}
                </Link>
                <div className="absolute right-1 w-72 hidden rounded border border-(--borders-soft) bg-(--background-2) shadow-lg group-hover:block overflow-hidden z-54">
                    {recentNotifs.length === 0 ? (
                        <p className="px-4 py-3 block text-xs text-(--foreground) hover:bg-(--background)">
                            No new notification at the moment.
                        </p>
                    ) : (
                        <div className="flex flex-col divide-y divide-(--borders-soft)">
                            {recentNotifs.map((n) => (
                                <Link
                                    key={n.id}
                                    href={n.link || "/inbox"}
                                    className="px-4 py-2.5 flex flex-col gap-0.5 hover:bg-(--background)"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`text-xs truncate ${n.is_read ? "text-(--foreground-2)" : "font-semibold text-(--foreground)"}`}>
                                            {n.title}
                                        </span>
                                        <span className="text-[10px] font-mono text-(--foreground-3) shrink-0">
                                            {formatRelativeTime(n.created_at)}
                                        </span>
                                    </div>
                                    {n.body && <span className="text-xs text-(--foreground-3) truncate">{n.body}</span>}
                                </Link>
                            ))}
                        </div>
                    )}
                    <Link
                        href="/inbox"
                        className="px-4 py-2 block text-center text-xs font-semibold text-(--accent-strong) bg-(--background) border-t border-(--borders-soft) hover:underline"
                    >
                        Open Inbox
                    </Link>
                </div>
            </div>
            <div className="group relative py-3">
                <IconMask src="/person.svg" className="w-11 h-11 transition-colors fill-current stroke-current hover:shadow-xl" />
                <div className="absolute right-1 w-32 hidden rounded border border-(--borders-soft) bg-(--background-2) shadow-lg group-hover:block overflow-hidden z-54">
                    <Link
                        href="/profile"
                        className="px-4 py-2 block text-(--foreground) bg-(--background-2) hover:bg-(--background)"
                    >
                        Profile
                    </Link>
                    <Link
                        href="/settings"
                        className="px-4 py-2 block text-(--foreground) bg-(--background-2) hover:bg-(--background)"
                    >
                        Settings
                    </Link>
                </div>
            </div>
        </div>
        <div id="sidenav" className="fixed top-0 left-0 w-full h-screen hidden z-900">
            <div className="relative w-full md:w-fit min-w-[25%] h-screen flex flex-col bg-(--background) border-solid md:rounded-r-xl overflow-hidden z-999">
                <div className="w-full flex justify-between border-b border-solid border-(--borders-soft)">
                    <Link
                        href="/"
                        className="relative w-fit flex"
                    >
                        <Image
                            className={`${theme === "dark" ? "invert brightness-0" : ""} ml-5 relative w-25 object-contain`}
                            src="/prsvlogocut.png"
                            loading="eager"
                            alt="prsv logo"
                            width={200}
                            height={200}
                            priority
                        />
                    </Link>
                    <button
                        className="px-4 py-2.5 text-xl font-sans font-extralight text-(--danger) hover:bg-red-500 hover:text-white cursor-pointer"
                        onClick={() => {
                            const sidenav = document.getElementById('sidenav');
                            if (sidenav) { sidenav.style.display = 'none'; }
                        }}>
                        X
                    </button>
                </div>
                <div className="px-5 py-2 w-full flex flex-col gap-0.5 border-b border-solid border-(--borders-soft)">
                    <Link
                        href="/dashboard"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Dashboard
                    </Link>
                    <Link
                        href="/inbox"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Inbox
                    </Link>
                    <Link
                        href="/portal"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Portal
                    </Link>
                    <Link
                        href="/forum"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Forum
                    </Link>
                    <Link
                        href="/help"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Documentation
                    </Link>
                </div>
                <div className="px-5 py-2 w-full flex flex-col gap-0.5">
                    <Link
                        href="/profile"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Profile
                    </Link>
                    <Link
                        href="/settings"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Settings
                    </Link>
                    <Link
                        href="/studio"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Organization Studio
                    </Link>
                    <Link
                        href="/docs-editor"
                        className="px-1.5 py-1 w-full block text-(--foreground) hover:bg-(--background-2) rounded"
                    >
                        Project Docs Editor
                    </Link>
                </div>
                {user && (
                <>
                <div className="mt-auto mb-5 px-5 py-2 w-full flex flex-col gap-0.5">
                    <a
                        href="/logout"
                        className="px-1.5 py-1 w-full block text-nowrap text-(--danger) hover:bg-red-500 hover:text-white rounded"
                    >
                        Log-out
                    </a>
                </div>
                </>
                )}
            </div>
            <div className="relative md:w-[75%] h-screen z-999"
                onClick={() => {
                    const sidenav = document.getElementById('sidenav');
                    if (sidenav) { sidenav.style.display = 'none'; }
                }}>
            </div>
        </div>
    </header>
  );
}