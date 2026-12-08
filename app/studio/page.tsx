import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchUserMemberships, type AdminProjectRow, type AuditLogRow, type OrgMemberRow } from "@/utils/lib/admin";
import StudioUI from "./studio";

export const metadata: Metadata = {
  title: "Studio",
  description: "",
};

export default async function StudioPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const memberships = await fetchUserMemberships(supabase, user.id);
  const orgIds = memberships.map((m) => m.organization_id);
  const [projectsRes, membersRes, auditResults] = await Promise.all([
    orgIds.length > 0
      ? supabase
          .from("projects")
          .select("id, organization_id, slug, name, description, project_type, repo_url, image_url, enabled, approval_status, deleted_at, created_at")
          .in("organization_id", orgIds)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    orgIds.length > 0
      ? supabase
          .from("organization_members")
          .select("organization_id, user_id, role, created_at")
          .in("organization_id", orgIds)
      : Promise.resolve({ data: [] }),
    Promise.all(
      orgIds.map(async (orgId) => {
        const { data } = await supabase.rpc("org_list_audit_logs", { p_org_id: orgId, p_limit: 100 });
        return (data ?? []) as AuditLogRow[];
      })
    ),
  ]);
  const memberRows = membersRes.data ?? [];
  const memberUserIds = Array.from(new Set(memberRows.map((m) => m.user_id)));
  const profilesRes = memberUserIds.length > 0
    ? await supabase.from("profiles").select("id, username").in("id", memberUserIds)
    : { data: [] as { id: string; username: string | null }[] };
  const nameMap = new Map<string, string>();
  for (const p of profilesRes.data ?? []) {
    nameMap.set(p.id, p.username?.trim() || "member");
  }
  const orgNameMap = new Map(memberships.map((m) => [m.organization_id, m.organization_name]));
  const projects: AdminProjectRow[] = (projectsRes.data ?? []).map((p) => ({
    ...p,
    organization_name: orgNameMap.get(p.organization_id) ?? null,
    approval_status: (p.approval_status as "pending" | "approved" | "rejected") ?? "approved",
    deleted_by_username: null,
  }));
  const members: OrgMemberRow[] = memberRows.map((m) => ({
    organization_id: m.organization_id,
    user_id: m.user_id,
    username: nameMap.get(m.user_id) ?? "member",
    role: m.role,
    created_at: m.created_at,
  }));
  const auditLogs: AuditLogRow[] = auditResults.flat();
  return (
    <StudioUI
      currentUserId={user.id}
      memberships={memberships}
      initialProjects={projects}
      initialMembers={members}
      initialAuditLogs={auditLogs}
    />
  );
}
