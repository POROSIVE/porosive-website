import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchPublicProjects, getProjectTypeLabel } from "@/utils/lib/portal";
import { fetchUserMemberships, getPorosiveMembership } from "@/utils/lib/admin";

export const metadata: Metadata = {
  title: "Docs Editor",
  description: "",
};

export default async function DocsEditorIndex() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [memberships, approvedProjects] = await Promise.all([
    fetchUserMemberships(supabase, user.id),
    fetchPublicProjects(supabase),
  ]);
  const porosive = getPorosiveMembership(memberships);
  const editableOrgIds = new Set(
    memberships
      .filter((m) => ["founder", "owner", "admin", "developer"].includes(m.role.toLowerCase()))
      .map((m) => m.organization_id)
  );
  const editableProjects = porosive
    ? approvedProjects
    : approvedProjects.filter((p) => p.organization_id && editableOrgIds.has(p.organization_id));

  return (
    <main className="p-3.5 pb-24 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-6 overflow-x-hidden">
      <div className="mt-25 px-6 py-8 w-[75%] portrait:w-full flex flex-wrap items-end justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-(--foreground)">
            Documentation Editor
          </h1>
          <p className="text-sm text-(--foreground-2)">
            Select an approved project to create or edit its documentation.
          </p>
        </div>
        <Link href={porosive ? "/admin" : "/studio"} className="px-5 h-10 flex items-center justify-center rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground)">
          Back
        </Link>
      </div>

      <section className="w-[75%] portrait:w-full">
        {editableProjects.length === 0 ? (
          <div className="p-10 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
            No approved projects available for your account to edit yet. Register a project first and wait for approval.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {editableProjects.map((project) => (
              <Link
                key={project.id}
                href={`/docs-editor/${project.slug}`}
                className="p-6 flex flex-col justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) hover:-translate-1 hover:shadow-(--drop-h) transition duration-150"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-(--foreground-3)">
                    <span>/{project.slug}</span>
                    <span>{getProjectTypeLabel(project.project_type)}</span>
                  </div>
                  <h2 className="text-xl font-semibold text-(--foreground)">{project.name}</h2>
                  {project.description && <p className="text-xs text-(--foreground-2) line-clamp-2">{project.description}</p>}
                </div>
                <span className="text-xs font-semibold text-(--accent-strong)">Open Editor →</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
