import type { SupabaseClient } from "@supabase/supabase-js";

export type OrgMembership = {
  organization_id: string;
  organization_name: string;
  role: string;
};
export type AdminProjectRow = {
  id: string;
  organization_id: string;
  organization_name: string | null;
  slug: string;
  name: string;
  description: string;
  project_type: string;
  repo_url: string | null;
  image_url?: string | null;
  enabled: boolean;
  approval_status: "pending" | "approved" | "rejected";
  deleted_at: string | null;
  deleted_by_username: string | null;
  created_at: string;
};
export type DeletedThreadRow = {
  id: string;
  project_id: string | null;
  project_name: string | null;
  author_id: string;
  author_username: string;
  title: string;
  body: string;
  category: string;
  status: string;
  replies_count: number;
  upvotes_count: number;
  created_at: string;
  deleted_at: string;
  deleted_by_username: string;
};
export type AdminOrgRow = {
  id: string;
  name: string;
  created_at: string;
  members_count: number;
  projects_count: number;
};
export type OrgMemberRow = {
  organization_id: string;
  user_id: string;
  username: string;
  role: string;
  created_at: string;
};
export type AdminDocRow = {
  id: string;
  project_id: string;
  project_name: string;
  project_slug: string;
  slug: string;
  title: string;
  summary: string;
  section: string;
  content: string;
  sort_order: number;
  published: boolean;
  updated_at: string;
};
export type AuditLogRow = {
  id: string;
  organization_id: string | null;
  organization_name: string | null;
  actor_user_id: string | null;
  actor_username: string;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export function isFounderRole(role: string|null|undefined): boolean {
  const r = (role ?? "").toLowerCase();
  return r === "founder" || r === "owner";
}
export function isAdminRole(role: string|null|undefined): boolean {
  const r = (role ?? "").toLowerCase();
  return r === "founder" || r === "owner" || r === "admin";
}

export async function fetchUserMemberships(supabase: SupabaseClient, userId: string): Promise<OrgMembership[]> {
  const { data: rows } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", userId);
  if (!rows || rows.length === 0) return [];
  const orgIds = Array.from(new Set(rows.map((r) => r.organization_id)));
  const { data: orgs } = await supabase.from("organizations").select("id, name").in("id", orgIds);
  const nameMap = new Map<string, string>();
  for (const o of orgs ?? []) {
    nameMap.set(o.id, o.name);
  }
  return rows.map((r) => ({
    organization_id: r.organization_id,
    organization_name: nameMap.get(r.organization_id) ?? "Organization",
    role: r.role,
  }));
}

export function getPorosiveMembership(memberships: OrgMembership[]): OrgMembership | null {
  return memberships.find((m) => m.organization_name.trim().toLowerCase() === "porosive") ?? null;
}