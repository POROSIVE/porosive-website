import { createClient } from '@/utils/lib/supabase/server'
import { redirect } from 'next/navigation'
import { fetchPublicProjects, fetchUserForumActivity } from '@/utils/lib/portal'
import { fetchUserNotifications } from '@/utils/lib/notifications'
import DashboardUI from './dashboard'
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Dashboard",
  description: "",
};

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const [profileRes, statsRes, projects, notifications] = await Promise.all([
    supabase.from('profiles').select('username').eq('id', user.id).single(),
    supabase.from('user_stats').select('id, stat_name, stat_value').eq('user_id', user.id),
    fetchPublicProjects(supabase),
    fetchUserNotifications(supabase, user.id, 15),
  ])
  const { threads, replies } = await fetchUserForumActivity(supabase, user.id, projects)
  const now = new Date()
  const date = now.toLocaleDateString('en-GB')
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }).toUpperCase()
  return (
    <DashboardUI
      user={user}
      profile={profileRes.data ?? null}
      dates={date ?? null}
      times={time ?? null}
      stats={statsRes.data ?? []}
      threads={threads}
      replies={replies}
      initialNotifications={notifications}
    />
  )
}
