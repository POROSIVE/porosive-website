import type { Metadata } from "next";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchForumThreads, fetchPublicProjects, fetchPublishedDocs } from "@/utils/lib/portal";
import PortalUI from "./portalhome";

export const metadata: Metadata = {
  title: "Help Portal",
  description:
    "help and documentation hub for our software.",
};

export default async function PortalHomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const projects = await fetchPublicProjects(supabase);
  const [{ threads, schemaReady }, { docs }] = await Promise.all([
    fetchForumThreads(supabase, projects, user?.id ?? null, 30),
    fetchPublishedDocs(supabase),
  ]);
  const docCountByProject: Record<string, number> = {};
  for (const doc of docs) {
    docCountByProject[doc.project_id] = (docCountByProject[doc.project_id] ?? 0) + 1;
  }
  return (
    <PortalUI
      user={user}
      projects={projects}
      initialThreads={threads}
      docCountByProject={docCountByProject}
      schemaReady={schemaReady}
    />
  );
}
