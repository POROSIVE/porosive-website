"use client"
import Image from "next/image";
import { User } from '@supabase/supabase-js'
import { useSettings } from '@/components/settings_provider'
// import { IconMask } from '@/components/IconMask';

type ProfileData = {
  username: string | null 
}
type Stat = { 
     id: number 
     stat_name: string 
     stat_value: number
    }
type Props = {
     user: User
     profile: ProfileData | null
     stats: Stat[] 
     dates: string | null
     times: string | null
    }
export default function Profile({ user, profile, stats, dates, times }: Props) {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;
  const displayName = profile?.username?.trim() || user.email?.split("@")[0] || "Your Profile"
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-0.5 overflow-x-hidden">
      <div className="min-h-lvh w-full overflow-x-hidden px-4 py-10 sm:px-6">
        <div className="mt-10 mx-auto flex w-full max-w-5xl flex-col">
          <header className="rounded-t-md overflow-hidden">
            {/* to be changed with dynamic banners */}
            <Image
              className={`${theme === "dark" ? "invert" : ""} w-full aspect-10/2 object-cover z-1`}
              src="/contoour.png"
              alt="prsv logo"
              width={800}
              height={800}
              priority
            />
          </header>
          <section className="mb-6 flex flex-col gap-6 rounded-b-md border border-zinc-600 bg-(--background-2) p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex min-w-0 items-center gap-5">
              <div aria-hidden="true" className={`flex size-20 shrink-0 items-center justify-center rounded-full border border-(--borders) bg-(--surface) text-2xl font-semibold ${theme === "dark" ? "text-black" : "text-white"}`}>
                {initials || "?"}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-semibold tracking-tight text-(--foreground)">
                  {displayName}
                </h2>
                <p className="mt-1 truncate text-sm text-(--foreground-2)">
                  {user.email ?? "No Email"}
                </p>
              </div>
            </div>
            {dates && (
              <p className="shrink-0 text-sm text-(--foreground-2)">
                {dates}
                {times ? ` · ${times}` : ""}
              </p>
            )}
          </section>
          <section aria-labelledby="stats">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <h2
                  id="stats-heading"
                  className="text-lg font-semibold text-(--foreground)"
                >
                  Account stats
                </h2>
                <p className="mt-1 text-sm text-(--foreground-2)">
                  A quick overview of your activity.
                </p>
              </div>
              <span className="text-sm text-(--foreground-2)">
                {stats.length} {stats.length === 1 ? "stat" : "stats"}
              </span>
            </div>

            {stats.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stats.map((stat) => (
                  <article
                    key={stat.id}
                    className="rounded-xl border border-zinc-600 bg-(--background-2) p-5 transition-colors hover:border-zinc-500"
                  >
                    <p className="text-sm font-medium text-(--foreground-2)">
                      {stat.stat_name}
                    </p>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-(--foreground)">
                      {stat.stat_value}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-600 px-5 py-8 text-center">
                <p className="font-medium text-(--foreground)">No stats yet</p>
                <p className="mt-1 text-sm text-(--foreground-2)">
                  Your activity stats will appear here when available.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
