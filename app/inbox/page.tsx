import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchPublicProjects } from "@/utils/lib/portal";
import { fetchUserNotifications, fetchUserSubscribedProjectIds } from "@/utils/lib/notifications";
import InboxUI from "./inbox";

export const metadata: Metadata = {
  title: "Inbox",
  description: "",
};

export default async function InboxPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [notifications, subscribedIds, projects] = await Promise.all([
    fetchUserNotifications(supabase, user.id, 60),
    fetchUserSubscribedProjectIds(supabase, user.id),
    fetchPublicProjects(supabase),
  ]);
  return (
    <InboxUI
      userId={user.id}
      initialNotifications={notifications}
      initialSubscribedIds={subscribedIds}
      projects={projects}
    />
  )
};