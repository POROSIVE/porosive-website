import type { SupabaseClient } from "@supabase/supabase-js";

export type NotificationType = "announcement" | "project_created" | "doc_published" | "system";
export type NotificationItem = {
  id: string;
  user_id: string;
  organization_id: string | null;
  project_id: string | null;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};
export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  announcement: "Announcement",
  project_created: "Project",
  doc_published: "Documentation",
  system: "System",
};

export async function fetchUserNotifications(supabase:SupabaseClient, userId:string, limit = 50): Promise<NotificationItem[]> {
  const {data,error} = await supabase
    .from("user_notifications")
    .select("id, user_id, organization_id, project_id, type, title, body, link, is_read, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data as NotificationItem[];
}
export async function fetchUserSubscribedProjectIds(supabase:SupabaseClient, userId:string): Promise<string[]> {
  const {data,error} = await supabase
    .from("topic_subscriptions")
    .select("project_id")
    .eq("user_id", userId)
  if (error || !data) return [];
  return data.map((r) => String(r.project_id));
}