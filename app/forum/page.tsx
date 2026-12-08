import type { Metadata } from "next";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchForumThreads, fetchPublicProjects } from "@/utils/lib/portal";
import { fetchUserSubscribedProjectIds } from "@/utils/lib/notifications";
import ForumPage from "./forum";

export const metadata: Metadata = {
  title: {
    default: "Forum",
    template: "Forum / %s",
  },
  description:
    "Discussion forum for bug reports, specific issues and general topic related to every registered project/product in this platform.",
};
type PageProps = {
  searchParams: Promise<{
    topic?: string;
    category?: string;
    q?: string;
    new?: string;
  }>;
};

export default async function Forum({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [profileRes, projects, subscribedProjectIds] = await Promise.all([
    user
      ? supabase.from("profiles").select("username").eq("id", user.id).single()
      : Promise.resolve({ data: null }),
    fetchPublicProjects(supabase),
    user ? fetchUserSubscribedProjectIds(supabase, user.id) : Promise.resolve([]),
  ]);
  const { threads, schemaReady } = await fetchForumThreads(supabase, projects, user?.id ?? null, 60);
  return (
    <ForumPage
      user={user}
      profile={profileRes.data ?? null}
      projects={projects}
      initialThreads={threads}
      schemaReady={schemaReady}
      initialTopic={params.topic ?? "all"}
      initialCategory={params.category ?? "all"}
      initialQuery={params.q ?? ""}
      openComposerInitially={params.new === "1"}
      initialSubscribedIds={subscribedProjectIds}
    />
  );
}
