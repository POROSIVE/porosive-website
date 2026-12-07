"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/lib/supabase/client";
import { getProjectTypeLabel } from "@/utils/lib/portal";
import { isAdminRole, isFounderRole, type AdminProjectRow, type OrgMemberRow, type OrgMembership } from "@/utils/lib/admin";

type Props = {
  currentUserId: string;
  memberships: OrgMembership[];
  initialProjects: AdminProjectRow[];
  initialMembers: OrgMemberRow[];
};

export default function StudioUI({ currentUserId, memberships, initialProjects, initialMembers }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [activeOrgId, setActiveOrgId] = useState<string>(memberships[0]?.organization_id ?? "");
  const [projects, setProjects] = useState<AdminProjectRow[]>(initialProjects);
  const [members, setMembers] = useState<OrgMemberRow[]>(initialMembers);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [projName, setProjName] = useState("");
  const [projSlug, setProjSlug] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projType, setProjType] = useState("oss");
  const [projRepo, setProjRepo] = useState("");
  const [savingProj, setSavingProj] = useState(false);
  const [memberUsername, setMemberUsername] = useState("");
  const [memberRole, setMemberRole] = useState("developer");
  const [savingMember, setSavingMember] = useState(false);

  const activeOrg = memberships.find((m) => m.organization_id === activeOrgId) ?? null;
  const isFounder = isFounderRole(activeOrg?.role);
  const canRegisterProject = isAdminRole(activeOrg?.role);
  const orgProjects = projects.filter((p) => p.organization_id === activeOrgId);
  const orgMembers = members.filter((m) => m.organization_id === activeOrgId);

  async function handleRegisterProject(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrg || !canRegisterProject) return;
    setSavingProj(true);
    setNotice(null);
    const cleanSlug = (projSlug.trim() || projName.trim()).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const { data, error } = await supabase.rpc("org_register_project", {
      p_org_id: activeOrg.organization_id,
      p_name: projName,
      p_slug: cleanSlug,
      p_description: projDesc,
      p_project_type: projType,
      p_repo_url: projRepo || null,
    });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      const autoApproved = activeOrg.organization_name.trim().toLowerCase() === "porosive";
      setProjects((prev) => [
        {
          id: String(data),
          organization_id: activeOrg.organization_id,
          organization_name: activeOrg.organization_name,
          slug: cleanSlug,
          name: projName.trim(),
          description: projDesc.trim(),
          project_type: projType,
          repo_url: projRepo.trim() || null,
          enabled: true,
          approval_status: autoApproved ? "approved" : "pending",
          deleted_at: null,
          deleted_by_username: null,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setProjName("");
      setProjSlug("");
      setProjDesc("");
      setProjRepo("");
      setNotice({
        type: "ok",
        text: autoApproved
          ? "Project registered and approved."
          : "Project submitted for POROSIVE admin approval before appearing in forum topics and docs.",
      });
    }
    setSavingProj(false);
  }

  async function handleDeleteProject(projectId: string) {
    setNotice(null);
    const { error } = await supabase.rpc("org_soft_delete_project", { p_project_id: projectId });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setNotice({ type: "ok", text: "Project removed." });
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrg || !isFounder) return;
    setSavingMember(true);
    setNotice(null);
    const { error } = await supabase.rpc("org_add_member", {
      p_org_id: activeOrg.organization_id,
      p_username: memberUsername,
      p_role: memberRole,
    });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setMembers((prev) => [
        ...prev.filter((m) => !(m.organization_id === activeOrg.organization_id && m.username.toLowerCase() === memberUsername.trim().toLowerCase())),
        {
          organization_id: activeOrg.organization_id,
          user_id: crypto.randomUUID(),
          username: memberUsername.trim(),
          role: memberRole,
          created_at: new Date().toISOString(),
        },
      ]);
      setMemberUsername("");
      setNotice({ type: "ok", text: "Member added to organization." });
    }
    setSavingMember(false);
  }

  async function handleRemoveMember(userId: string) {
    if (!activeOrg || !isFounder) return;
    const { error } = await supabase.rpc("org_remove_member", { p_org_id: activeOrg.organization_id, p_user_id: userId });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setMembers((prev) => prev.filter((m) => !(m.organization_id === activeOrg.organization_id && m.user_id === userId)));
    }
  }

  if (memberships.length === 0) {
    return (
      <main className="p-3.5 w-full min-h-lvh flex flex-col items-center justify-center">
        <div className="p-8 max-w-lg text-center flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
          <h1 className="text-2xl font-semibold text-(--foreground)">No Organization Assigned</h1>
          <p className="text-sm text-(--foreground-2)">
            You are not a member of any organization yet. Ask your organization founder or a POROSIVE admin to add your username.
          </p>
          <Link href="/dashboard" className="mx-auto mt-2 px-5 h-10 flex items-center justify-center rounded-full text-xs font-semibold border border-(--borders) text-(--foreground)">
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-6 pb-24 overflow-x-hidden">
      <div className="mt-25 px-6 py-8 w-[75%] portrait:w-full flex flex-wrap items-end justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-mono uppercase tracking-[0.18em] text-(--foreground-3)">
            Organization Studio • {activeOrg?.role}
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-(--foreground)">
            {activeOrg?.organization_name}
          </h1>
          <p className="text-sm text-(--foreground-2)">
            Manage your organization&apos;s projects, documentation, and team members.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {memberships.length > 1 && (
            <select
              value={activeOrgId}
              onChange={(e) => setActiveOrgId(e.target.value)}
              aria-label="Select organization"
              className="h-10 px-3.5 rounded-full bg-(--background) border border-(--borders-soft) text-xs text-(--foreground)"
            >
              {memberships.map((m) => (
                <option key={m.organization_id} value={m.organization_id}>
                  {m.organization_name} ({m.role})
                </option>
              ))}
            </select>
          )}
          <Link
            href="/docs-editor"
            className="relative px-5 h-10 flex items-center justify-center text-xs font-semibold text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full overflow-hidden hoverable"
          >
            Docs Editor
          </Link>
        </div>
      </div>

      {notice && (
        <div className={`w-[75%] portrait:w-full px-5 py-3 rounded-xl border text-xs font-medium ${notice.type === "err" ? "border-(--danger) bg-(--danger-soft) text-(--danger)" : "border-(--success) bg-(--success-soft) text-(--success)"}`}>
          {notice.text}
        </div>
      )}

      <section className="w-[75%] portrait:w-full grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
        {/* Organization Projects */}
        <div className="flex flex-col gap-4">
          <h2 className="text-sm font-mono uppercase tracking-[0.16em] text-(--foreground-3)">
            Your Projects ({orgProjects.length})
          </h2>

          {orgProjects.length === 0 ? (
            <div className="p-8 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
              No projects registered under {activeOrg?.organization_name} yet.
            </div>
          ) : (
            orgProjects.map((project) => (
              <div key={project.id} className="p-5 flex flex-wrap items-center justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono border border-(--borders-soft) text-(--foreground-2)">
                      {getProjectTypeLabel(project.project_type)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        project.approval_status === "approved"
                          ? "bg-(--success-soft) text-(--success)"
                          : project.approval_status === "rejected"
                            ? "bg-(--danger-soft) text-(--danger)"
                            : "bg-(--warning-soft) text-(--warning)"
                      }`}
                    >
                      {project.approval_status === "pending" ? "Pending POROSIVE approval" : project.approval_status}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-(--foreground)">
                    {project.name} <span className="text-xs font-mono text-(--foreground-3)">/{project.slug}</span>
                  </h3>
                  {project.description && <p className="text-xs text-(--foreground-2)">{project.description}</p>}
                </div>

                <div className="flex items-center gap-2">
                  {project.approval_status === "approved" && (
                    <Link
                      href={`/docs-editor/${project.slug}`}
                      className="px-4 py-1.5 rounded-full text-xs font-semibold border border-(--borders) text-(--foreground) hover:bg-(--surface-hover)"
                    >
                      Edit Docs
                    </Link>
                  )}
                  {canRegisterProject && (
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(project.id)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-(--danger-soft) text-(--danger) cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}

          {canRegisterProject && (
            <form onSubmit={handleRegisterProject} className="mt-2 p-6 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <h3 className="text-lg font-semibold text-(--foreground)">
                Register New Project
              </h3>
              <p className="text-xs text-(--foreground-3)">
                Submitted projects require POROSIVE admin or founder approval before appearing in Help Portal topics and documentation.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={projName}
                  onChange={(e) => {
                    setProjName(e.target.value);
                    if (!projSlug) setProjSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
                  }}
                  placeholder="Project Name"
                  className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                />
                <input
                  type="text"
                  required
                  value={projSlug}
                  onChange={(e) => setProjSlug(e.target.value)}
                  placeholder="project-slug"
                  className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm font-mono text-(--foreground)"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={projType}
                  onChange={(e) => setProjType(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                >
                  <option value="oss">Open Source</option>
                  <option value="commercial">Commercial</option>
                  <option value="platform">Platform</option>
                  <option value="tool">Tool</option>
                  <option value="service">Service</option>
                  <option value="game">Game</option>
                </select>
                <input
                  type="url"
                  value={projRepo}
                  onChange={(e) => setProjRepo(e.target.value)}
                  placeholder="Repository URL (optional)"
                  className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                />
              </div>
              <textarea
                rows={3}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Short project description..."
                className="p-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) resize-y"
              />
              <button
                type="submit"
                disabled={savingProj}
                className="relative w-fit px-6 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
              >
                {savingProj ? "Submitting..." : "Register Project"}
              </button>
            </form>
          )}
        </div>

        {/* Organization Members */}
        <aside className="flex flex-col gap-4">
          <h2 className="text-sm font-mono uppercase tracking-[0.16em] text-(--foreground-3)">
            Team Members ({orgMembers.length})
          </h2>

          <div className="p-5 flex flex-col divide-y divide-(--borders-soft) bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
            {orgMembers.map((m) => (
              <div key={`${m.organization_id}-${m.user_id}`} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-(--foreground)">{m.username}</span>
                  <span className="text-xs font-mono text-(--foreground-3)">{m.role}</span>
                </div>
                {isFounder && m.user_id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(m.user_id)}
                    className="text-xs text-(--danger) hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          {isFounder && (
            <form onSubmit={handleAddMember} className="p-5 flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <h3 className="text-base font-semibold text-(--foreground)">Add Member</h3>
              <input
                type="text"
                required
                value={memberUsername}
                onChange={(e) => setMemberUsername(e.target.value)}
                placeholder="Profile username"
                className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
              />
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                className="h-10 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
              >
                <option value="developer">Developer</option>
                <option value="admin">Admin</option>
                <option value="member">Member</option>
              </select>
              <button
                type="submit"
                disabled={savingMember}
                className="relative h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
              >
                {savingMember ? "Adding..." : "Add to Organization"}
              </button>
            </form>
          )}
        </aside>
      </section>
    </main>
  );
}
