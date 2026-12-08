import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchForumThreads, fetchPublicProjects } from "@/utils/lib/portal";
import { fetchUserMemberships, getPorosiveMembership, isAdminRole, type AdminDocRow, type AdminOrgRow, type AdminProjectRow, type AuditLogRow, type DeletedThreadRow } from "@/utils/lib/admin";
import AdminUI from "./admin";

export const metadata: Metadata = {
  title: "Admin",
  description: "",
};

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const memberships = await fetchUserMemberships(supabase, user.id);
  const porosive = getPorosiveMembership(memberships);
  if (!porosive) redirect("/dashboard");
  const [projectsRpc, deletedThreadsRpc, orgsRpc, auditLogsRpc, publicProjects, docsRes] = await Promise.all([
    supabase.rpc("admin_list_all_projects"),
    supabase.rpc("admin_list_deleted_threads"),
    supabase.rpc("admin_list_organizations"),
    supabase.rpc("admin_list_audit_logs", { p_limit: 250 }),
    fetchPublicProjects(supabase),
    supabase.from("project_docs").select("id, project_id, slug, title, summary, section, content, sort_order, published, updated_at").order("updated_at", { ascending: false }).limit(100),
  ]);
  const allProjects: AdminProjectRow[] = (projectsRpc.data ?? []) as AdminProjectRow[];
  const deletedThreads: DeletedThreadRow[] = (deletedThreadsRpc.data ?? []) as DeletedThreadRow[];
  const organizations: AdminOrgRow[] = (orgsRpc.data ?? []).map((o: AdminOrgRow) => ({
    ...o,
    members_count: Number(o.members_count) || 0,
    projects_count: Number(o.projects_count) || 0,
  }));
  const auditLogs: AuditLogRow[] = (auditLogsRpc.data ?? []) as AuditLogRow[];
  const { threads: activeThreads } = await fetchForumThreads(supabase, publicProjects, user.id, 60);
  const projectMap = new Map(allProjects.map((p) => [p.id, p]));
  const docs: AdminDocRow[] = (docsRes.data ?? []).map((d) => {
    const proj = projectMap.get(d.project_id);
    return {
      ...d,
      project_name: proj?.name ?? "Project",
      project_slug: proj?.slug ?? "",
    };
  });
  const rpcReady = !projectsRpc.error && !deletedThreadsRpc.error && !orgsRpc.error;
  return (
    <AdminUI
      role={porosive.role}
      canManageOrgs={isAdminRole(porosive.role)}
      porosiveOrgId={porosive.organization_id}
      initialProjects={allProjects}
      initialActiveThreads={activeThreads}
      initialDeletedThreads={deletedThreads}
      initialDocs={docs}
      initialOrgs={organizations}
      initialAuditLogs={auditLogs}
      rpcReady={rpcReady}
    />
  );
}
