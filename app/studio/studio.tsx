"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/lib/supabase/client";
import { formatRelativeTime, getProjectTypeLabel } from "@/utils/lib/portal";
import { isAdminRole, isFounderRole, type AdminProjectRow, type AuditLogRow, type OrgMemberRow, type OrgMembership } from "@/utils/lib/admin";

type StudioTab = "projects" | "register" | "announcements" | "members" | "audit"; 
type Props = {
  currentUserId: string;
  memberships: OrgMembership[];
  initialProjects: AdminProjectRow[];
  initialMembers: OrgMemberRow[];
  initialAuditLogs: AuditLogRow[];
};

export default function StudioUI({ currentUserId, memberships, initialProjects, initialMembers, initialAuditLogs }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [activeOrgId, setActiveOrgId] = useState<string>(memberships[0]?.organization_id ?? "");
  const [tab, setTab] = useState<StudioTab>("projects");
  const [projects, setProjects] = useState<AdminProjectRow[]>(initialProjects);
  const [members, setMembers] = useState<OrgMemberRow[]>(initialMembers);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>(initialAuditLogs);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [projName, setProjName] = useState("");
  const [projSlug, setProjSlug] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projType, setProjType] = useState("oss");
  const [projRepo, setProjRepo] = useState("");
  const [projImage, setProjImage] = useState("");
  const [savingProj, setSavingProj] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editType, setEditType] = useState("oss");
  const [editRepo, setEditRepo] = useState("");
  const [editImage, setEditImage] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [memberUsername, setMemberUsername] = useState("");
  const [memberRole, setMemberRole] = useState("developer");
  const [savingMember, setSavingMember] = useState(false);

  const activeOrg = memberships.find((m) => m.organization_id === activeOrgId) ?? null;
  const isFounder = isFounderRole(activeOrg?.role);
  const canRegisterProject = isAdminRole(activeOrg?.role);
  const orgProjects = projects.filter((p) => p.organization_id === activeOrgId);
  const orgApprovedProjects = orgProjects.filter((p) => p.approval_status === "approved");
  const orgMembers = members.filter((m) => m.organization_id === activeOrgId);
  const orgAuditLogs = auditLogs.filter((l) => l.organization_id === activeOrgId);

  const [annProjectId, setAnnProjectId] = useState<string>(orgApprovedProjects[0]?.id ?? "");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annPinned, setAnnPinned] = useState(true);
  const [postingAnn, setPostingAnn] = useState(false);
  
  async function refreshOrgAuditLogs(orgId: string) {
    const { data } = await supabase.rpc("org_list_audit_logs", { p_org_id: orgId, p_limit: 100 });
    if (data) {
      setAuditLogs((prev) => [
        ...(data as AuditLogRow[]),
        ...prev.filter((l) => l.organization_id !== orgId),
      ]);
    }
  }

  function startEditProject(project: AdminProjectRow) {
    setEditingId(project.id);
    setEditName(project.name);
    setEditDesc(project.description);
    setEditType(project.project_type);
    setEditRepo(project.repo_url ?? "");
    setEditImage(project.image_url ?? "");
    setNotice(null);
  }
  
  async function handleSaveProjectEdit(e: React.FormEvent, projectId: string) {
    e.preventDefault();
    if (!activeOrg || !canRegisterProject) return;
    setSavingEdit(true);
    setNotice(null);
    const { error } = await supabase.rpc("org_update_project", {
      p_project_id: projectId,
      p_name: editName,
      p_description: editDesc,
      p_project_type: editType,
      p_repo_url: editRepo || null,
      p_image_url: editImage || null,
    });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                name: editName.trim(),
                description: editDesc.trim(),
                project_type: editType,
                repo_url: editRepo.trim() || null,
                image_url: editImage.trim() || null,
              }
            : p
        )
      );
      setEditingId(null);
      setNotice({ type: "ok", text: "Project updated." });
      refreshOrgAuditLogs(activeOrg.organization_id);
    }
    setSavingEdit(false);
  }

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
      p_image_url: projImage || null,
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
          image_url: projImage.trim() || null,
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
      setProjImage("");
      setTab("projects");
      setNotice({
        type: "ok",
        text: autoApproved
          ? "Project registered and approved."
          : "Project submitted for POROSIVE admin approval before appearing in forum topics and docs.",
      });
      refreshOrgAuditLogs(activeOrg.organization_id);
    }
    setSavingProj(false);
  }

  async function handleDeleteProject(projectId: string) {
    if (!activeOrg) return;
    setNotice(null);
    const { error } = await supabase.rpc("org_soft_delete_project", { p_project_id: projectId });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setNotice({ type: "ok", text: "Project removed." });
      refreshOrgAuditLogs(activeOrg.organization_id);
    }
  }

  async function handlePostAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    const targetProjectId = annProjectId || orgApprovedProjects[0]?.id;
    if (!activeOrg || !canRegisterProject || !targetProjectId) return;
    setPostingAnn(true);
    setNotice(null);
    const { error } = await supabase.rpc("org_post_announcement", {
      p_project_id: targetProjectId,
      p_title: annTitle,
      p_body: annBody,
      p_is_pinned: annPinned,
    });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setAnnTitle("");
      setAnnBody("");
      setNotice({ type: "ok", text: "Announcement posted and sent to topic subscribers." });
      refreshOrgAuditLogs(activeOrg.organization_id);
    }
    setPostingAnn(false);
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
      refreshOrgAuditLogs(activeOrg.organization_id);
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
      refreshOrgAuditLogs(activeOrg.organization_id);
    }
  }

  if (memberships.length === 0) {
    return (
      <main className="p-3.5 w-full min-h-lvh flex flex-col items-center justify-center">
        <div className="p-8 max-w-lg text-center flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
          <h1 className="text-2xl font-semibold text-(--foreground)">No Organization Assigned</h1>
          <p className="text-sm text-(--foreground-2)">
            You are not a member of any organization yet. Ask your organization to add your account username.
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
            Organization Studio - {activeOrg?.role}
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-(--foreground)">
            {activeOrg?.organization_name}
          </h1>
          <p className="text-sm text-(--foreground-2)">
            Manage your organization in our platform
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {memberships.length > 1 && (
            <select
              value={activeOrgId}
              onChange={(e) => {
                setActiveOrgId(e.target.value);
                setAnnProjectId("");
                setEditingId(null);
              }}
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
        <div className="p-2 flex flex-wrap items-center gap-1.5 bg-(--surface-card) border border-solid border-(--borders) rounded-lg w-fit">
          {(["projects", "register", "announcements", "members", "audit"] as StudioTab[]).map((item) => {
            if (item === "register" && !canRegisterProject) return null;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
                  tab === item ? "bg-(--foreground) text-(--background)" : "text-(--foreground-2) hover:bg-(--surface-hover)"
                }`}
              >
                {item === "register" ? "Register Project" : item === "audit" ? "Audit Logs" : item}
              </button>
            );
          })}
        </div>
        {tab === "projects" && (
          <div className="flex flex-col gap-3">
            {orgProjects.length === 0 ? (
              <div className="p-8 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
                No projects registered under {activeOrg?.organization_name} yet.
              </div>
            ) : (
              orgProjects.map((project) => (
                <div key={project.id} className="p-5 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono border border-(--borders-soft) text-(--foreground-2)">
                          {getProjectTypeLabel(project.project_type)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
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
                      {project.image_url && <p className="text-[11px] font-mono text-(--foreground-3) truncate max-w-xl">Image: {project.image_url}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canRegisterProject && (
                        <button
                          type="button"
                          onClick={() => (editingId === project.id ? setEditingId(null) : startEditProject(project))}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground) cursor-pointer"
                        >
                          {editingId === project.id ? "Cancel" : "Edit"}
                        </button>
                      )}
                      {project.approval_status === "approved" && (
                        <Link href={`/docs-editor/${project.slug}`} className="px-4 py-1.5 rounded-full text-xs font-semibold border border-(--borders) text-(--foreground) hover:bg-(--surface-hover)">
                          Edit Docs
                        </Link>
                      )}
                      {canRegisterProject && (
                        <button type="button" onClick={() => handleDeleteProject(project.id)} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-(--danger-soft) text-(--danger) cursor-pointer">
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {editingId === project.id && canRegisterProject && (
                    <form onSubmit={(e) => handleSaveProjectEdit(e, project.id)} className="pt-4 border-t border-(--borders-soft) flex flex-col gap-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Project Title"
                          className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                        />
                        <select
                          value={editType}
                          onChange={(e) => setEditType(e.target.value)}
                          className="h-10 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                        >
                          <option value="oss">Open Source</option>
                          <option value="commercial">Commercial</option>
                          <option value="platform">Platform</option>
                          <option value="tool">Tool</option>
                          <option value="service">Service</option>
                          <option value="game">Game</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={editImage}
                          onChange={(e) => setEditImage(e.target.value)}
                          placeholder="Project cover image URL or /path"
                          className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                        />
                        <input
                          type="url"
                          value={editRepo}
                          onChange={(e) => setEditRepo(e.target.value)}
                          placeholder="Repository URL (optional)"
                          className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Short project description..."
                        className="p-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) resize-y"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="relative px-5 h-9 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
                        >
                          {savingEdit ? "Saving..." : "Save Changes"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))
            )}
          </div>
        )}
        {tab === "register" && canRegisterProject && (
          <form onSubmit={handleRegisterProject} className="p-6 max-w-3xl flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-(--foreground)">Register New Project</h2>
              <p className="text-xs text-(--foreground-3)">
                Submitted projects require POROSIVE admin or founder approval before appearing in Help Portal topics and documentation.
              </p>
            </div>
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
            <input
              type="text"
              value={projImage}
              onChange={(e) => setProjImage(e.target.value)}
              placeholder="Project cover image URL or /path (optional)"
              className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
            />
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
        {tab === "announcements" && (
          canRegisterProject ? (
            <form onSubmit={handlePostAnnouncement} className="p-6 max-w-3xl flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold text-(--foreground)">Post Official Announcement</h2>
                <p className="text-xs text-(--foreground-3)">
                  It sent to every subscribed user's inbox.
                </p>
              </div>
              {orgApprovedProjects.length === 0 ? (
                <p className="text-xs text-(--foreground-3)">You need at least one approved project before posting announcements.</p>
              ) : (
                <>
                  <select
                    value={annProjectId || orgApprovedProjects[0]?.id || ""}
                    onChange={(e) => setAnnProjectId(e.target.value)}
                    required
                    className="h-10 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                  >
                    {orgApprovedProjects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Announcement title"
                    className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                  />
                  <textarea
                    rows={5}
                    required
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="Write announcement details..."
                    className="p-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) resize-y"
                  />
                  <label className="flex items-center gap-2 text-xs text-(--foreground-2) cursor-pointer">
                    <input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} />
                    <span>Pin post at top of the forum</span>
                  </label>
                  <button
                    type="submit"
                    disabled={postingAnn}
                    className="relative w-fit px-6 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
                  >
                    {postingAnn ? "Posting..." : "Announce"}
                  </button>
                </>
              )}
            </form>
          ) : (
            <div className="p-6 bg-(--surface-card) border border-(--borders-soft) rounded-xl text-xs text-(--foreground-3)">
              Only organization founders and admins can post official announcements.
            </div>
          )
        )}
        {tab === "members" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
            <div className="p-6 flex flex-col divide-y divide-(--borders-soft) bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              {orgMembers.map((m) => (
                <div key={`${m.organization_id}-${m.user_id}`} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-(--foreground)">{m.username}</span>
                    <span className="text-xs font-mono text-(--foreground-3)">{m.role}</span>
                  </div>
                  {isFounder && m.user_id !== currentUserId && (
                    <button type="button" onClick={() => handleRemoveMember(m.user_id)} className="text-xs text-(--danger) hover:underline cursor-pointer">
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            {isFounder ? (
              <form onSubmit={handleAddMember} className="p-6 flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
                <h2 className="text-base font-semibold text-(--foreground)">Add Member</h2>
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
            ) : (
              <div className="p-6 bg-(--surface-card) border border-(--borders-soft) rounded-xl text-xs text-(--foreground-3)">
                Only the organization founder can add or remove members.
              </div>
            )}
          </div>
        )}
        {tab === "audit" && (
          <div className="flex flex-col gap-2">
            {orgAuditLogs.length === 0 ? (
              <div className="p-8 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
                No activity recorded for {activeOrg?.organization_name} yet.
              </div>
            ) : (
              orgAuditLogs.map((log) => (
                <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-3 bg-(--surface-card) border border-(--borders-soft) rounded-xl">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-full font-mono font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                        {log.action}
                      </span>
                      <span className="text-(--foreground-3)">by {log.actor_username}</span>
                      <span className="text-(--foreground-3)">• {log.target_type}</span>
                    </div>
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <code className="text-[11px] font-mono text-(--foreground-3) truncate max-w-3xl">
                        {JSON.stringify(log.metadata)}
                      </code>
                    )}
                  </div>
                  <span className="text-xs font-mono text-(--foreground-3) shrink-0">
                    {formatRelativeTime(log.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </main>
  );
}
