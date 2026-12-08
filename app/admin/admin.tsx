"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/lib/supabase/client";
import { CATEGORY_LABELS, STATUS_LABELS, formatRelativeTime, getProjectTypeLabel, type ForumThreadItem, type ThreadStatus } from "@/utils/lib/portal";
import type { AdminDocRow, AdminOrgRow, AdminProjectRow, AuditLogRow, DeletedThreadRow } from "@/utils/lib/admin";

type Tab = "projects" | "forum" | "docs" | "announcements" | "orgs" | "audit";
type ProjectFilter = "all" | "pending" | "approved" | "rejected" | "deleted";
type Props = {
  role: string;
  canManageOrgs: boolean;
  porosiveOrgId: string;
  initialProjects: AdminProjectRow[];
  initialActiveThreads: ForumThreadItem[];
  initialDeletedThreads: DeletedThreadRow[];
  initialDocs: AdminDocRow[];
  initialOrgs: AdminOrgRow[];
  initialAuditLogs: AuditLogRow[];
  rpcReady: boolean;
};

export default function AdminUI({ role, canManageOrgs, porosiveOrgId, initialProjects, initialActiveThreads, initialDeletedThreads, initialDocs, initialOrgs, initialAuditLogs, rpcReady }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<Tab>("projects");
  const [projects, setProjects] = useState<AdminProjectRow[]>(initialProjects);
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>("all");
  const [activeThreads, setActiveThreads] = useState<ForumThreadItem[]>(initialActiveThreads);
  const [deletedThreads, setDeletedThreads] = useState<DeletedThreadRow[]>(initialDeletedThreads);
  const [docs, setDocs] = useState<AdminDocRow[]>(initialDocs);
  const [orgs, setOrgs] = useState<AdminOrgRow[]>(initialOrgs);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>(initialAuditLogs);
  const [auditQuery, setAuditQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [orgName, setOrgName] = useState("");
  const [founderUsername, setFounderUsername] = useState("");
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editType, setEditType] = useState("oss");
  const [editRepo, setEditRepo] = useState("");
  const [editImage, setEditImage] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const porosiveApprovedProjects = useMemo(
    () => projects.filter((p) => p.organization_id === porosiveOrgId && p.approval_status === "approved" && !p.deleted_at),
    [projects, porosiveOrgId]
  );
  const [annProjectId, setAnnProjectId] = useState<string>(porosiveApprovedProjects[0]?.id ?? "");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annPinned, setAnnPinned] = useState(true);
  const [postingAnn, setPostingAnn] = useState(false);
  const pendingCount = projects.filter((p) => p.approval_status === "pending" && !p.deleted_at).length;
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (projectFilter === "deleted") return Boolean(p.deleted_at);
      if (projectFilter === "all") return true;
      return !p.deleted_at && p.approval_status === projectFilter;
    });
  }, [projects, projectFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((l) =>
      l.action.toLowerCase().includes(q) ||
      (l.organization_name?.toLowerCase().includes(q) ?? false) ||
      l.actor_username.toLowerCase().includes(q) ||
      l.target_type.toLowerCase().includes(q) ||
      JSON.stringify(l.metadata ?? {}).toLowerCase().includes(q)
    );
  }, [auditLogs, auditQuery]);

  async function refreshAuditLogs() {
    const { data } = await supabase.rpc("admin_list_audit_logs", { p_limit: 250 });
    if (data) setAuditLogs(data as AuditLogRow[]);
  }

  function startEditProject(project:AdminProjectRow) {
    setEditingId(project.id);
    setEditName(project.name);
    setEditDesc(project.description);
    setEditType(project.project_type);
    setEditRepo(project.repo_url ?? "");
    setEditImage(project.image_url ?? "");
    setNotice(null);
  }

  async function handleSaveProjectEdit(e:React.FormEvent, projectId: string) {
    e.preventDefault();
    if (!canManageOrgs) return;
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
      refreshAuditLogs();
    }
    setSavingEdit(false);
  }

  function downloadFile(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  function exportAuditJson() {
    downloadFile("porosive-audit-logs.json", JSON.stringify(filteredAuditLogs, null, 2), "application/json");
  }

  function exportAuditCsv() {
    const headers = ["created_at", "organization", "actor", "action", "target_type", "target_id", "metadata"];
    const escape = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.join(","),
      ...filteredAuditLogs.map((l) =>
        [
          l.created_at,
          l.organization_name ?? "",
          l.actor_username,
          l.action,
          l.target_type,
          l.target_id ?? "",
          JSON.stringify(l.metadata ?? {}),
        ].map(escape).join(",")
      ),
    ];
    downloadFile("porosive-audit-logs.csv", lines.join("\n"), "text/csv;charset=utf-8");
  }

  async function handleApproval(projectId: string, status: "approved" | "rejected") {
    if (!canManageOrgs) return;
    setBusyId(projectId);
    setNotice(null);
    const { error } = await supabase.rpc("admin_set_project_approval", { p_project_id: projectId, p_status: status });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, approval_status: status, enabled: status === "approved" ? true : p.enabled } : p)));
      setNotice({ type: "ok", text: `Project marked as ${status}.` });
      refreshAuditLogs();
    }
    setBusyId(null);
  }

  async function handleToggleProjectDeleted(project: AdminProjectRow, del: boolean) {
    setBusyId(project.id);
    setNotice(null);
    const { error } = await supabase.rpc("admin_toggle_project_deleted", { p_project_id: project.id, p_delete: del });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, deleted_at: del ? new Date().toISOString() : null } : p)));
      setNotice({ type: "ok", text: del ? "Project moved to deleted archive." : "Project restored." });
      refreshAuditLogs();
    }
    setBusyId(null);
  }

  async function handleTogglePin(thread: ForumThreadItem) {
    setBusyId(thread.id);
    const next = !thread.is_pinned;
    const { error } = await supabase.from("forum_threads").update({ is_pinned: next }).eq("id", thread.id);
    if (!error) {
      setActiveThreads((prev) => prev.map((t) => (t.id === thread.id ? { ...t, is_pinned: next } : t)));
    }
    setBusyId(null);
  }

  async function handleThreadStatus(thread: ForumThreadItem, status: ThreadStatus) {
    setBusyId(thread.id);
    const { error } = await supabase.from("forum_threads").update({ status }).eq("id", thread.id);
    if (!error) {
      setActiveThreads((prev) => prev.map((t) => (t.id === thread.id ? { ...t, status } : t)));
    }
    setBusyId(null);
  }

  async function handleSoftDeleteThread(thread: ForumThreadItem) {
    setBusyId(thread.id);
    setNotice(null);
    const { error } = await supabase.rpc("admin_toggle_thread_deleted", { p_thread_id: thread.id, p_delete: true });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setActiveThreads((prev) => prev.filter((t) => t.id !== thread.id));
      setDeletedThreads((prev) => [
        {
          id: thread.id,
          project_id: thread.project_id,
          project_name: thread.project_name,
          author_id: thread.author_id,
          author_username: thread.author_username,
          title: thread.title,
          body: thread.body,
          category: thread.category,
          status: thread.status,
          replies_count: thread.replies_count,
          upvotes_count: thread.upvotes_count,
          created_at: thread.created_at,
          deleted_at: new Date().toISOString(),
          deleted_by_username: "you",
        },
        ...prev,
      ]);
      setNotice({ type: "ok", text: "Thread moved to deleted archive." });
      refreshAuditLogs();
    }
    setBusyId(null);
  }

  async function handleRestoreThread(thread: DeletedThreadRow) {
    setBusyId(thread.id);
    setNotice(null);
    const { error } = await supabase.rpc("admin_toggle_thread_deleted", { p_thread_id: thread.id, p_delete: false });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setDeletedThreads((prev) => prev.filter((t) => t.id !== thread.id));
      setNotice({ type: "ok", text: "Thread restored to forum." });
      refreshAuditLogs();
    }
    setBusyId(null);
  }

  async function handleToggleDocPublished(doc: AdminDocRow) {
    setBusyId(doc.id);
    const next = !doc.published;
    const { error } = await supabase.from("project_docs").update({ published: next }).eq("id", doc.id);
    if (!error) {
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, published: next } : d)));
      refreshAuditLogs();
    }
    setBusyId(null);
  }

  async function handleDeleteDoc(docId: string) {
    setBusyId(docId);
    const { error } = await supabase.from("project_docs").delete().eq("id", docId);
    if (!error) {
      setDocs((prev) => prev.filter((d) => d.id !== docId));
      refreshAuditLogs();
    }
    setBusyId(null);
  }

  async function handlePostAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!canManageOrgs || !annProjectId) return;
    setPostingAnn(true);
    setNotice(null);
    const {error} = await supabase.rpc("org_post_announcement", {
      p_project_id: annProjectId,
      p_title: annTitle,
      p_body: annBody,
      p_is_pinned: annPinned,
    });
    if (error) {
      setNotice({type: "err", text: error.message});
    } else {
      setAnnTitle("");
      setAnnBody("");
      setNotice({type: "ok", text: "Announcement posted and notified to subscribers"});
      refreshAuditLogs();
    }
    setPostingAnn(false);
  }

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    if (!canManageOrgs) return;
    setCreatingOrg(true);
    setNotice(null);
    const { data, error } = await supabase.rpc("admin_create_organization", {
      p_name: orgName,
      p_founder_username: founderUsername,
    });
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      setOrgs((prev) => [
        { id: String(data), name: orgName.trim(), created_at: new Date().toISOString(), members_count: 1, projects_count: 0 },
        ...prev,
      ]);
      setOrgName("");
      setFounderUsername("");
      setNotice({ type: "ok", text: "Organization created and founder assigned." });
      refreshAuditLogs();
    }
    setCreatingOrg(false);
  }

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-6 pb-24 overflow-x-hidden">
      <div className="mt-25 px-6 py-8 w-[75%] portrait:w-full flex flex-wrap items-end justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-mono uppercase tracking-[0.18em] text-(--foreground-3)">
            POROSIVE {role}
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-(--foreground)">
            Website Admin Console
          </h1>
        </div>
        <Link
          href="/docs-editor"
          className="relative px-5 h-10 flex items-center justify-center text-xs font-semibold text-(--foreground) bg-(--background) border border-solid border-(--borders) rounded-full overflow-hidden hoverable"
        >
          Docs Editor
        </Link>
      </div>

      {notice && (
        <div className={`w-[75%] portrait:w-full px-5 py-3 rounded-xl border text-xs font-medium ${notice.type === "err" ? "border-(--danger) bg-(--danger-soft) text-(--danger)" : "border-(--success) bg-(--success-soft) text-(--success)"}`}>
          {notice.text}
        </div>
      )}

      <div className="w-[75%] portrait:w-full grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
          <span className="text-3xl font-semibold text-(--warning)">{pendingCount}</span>
          <span className="text-xs font-mono text-(--foreground-3)">Pending projects</span>
        </div>
        <div className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
          <span className="text-3xl font-semibold text-(--foreground)">{deletedThreads.length}</span>
          <span className="text-xs font-mono text-(--foreground-3)">Deleted threads</span>
        </div>
        <div className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
          <span className="text-3xl font-semibold text-(--foreground)">{docs.length}</span>
          <span className="text-xs font-mono text-(--foreground-3)">Doc articles</span>
        </div>
        <div className="p-5 flex flex-col gap-1 bg-(--surface-card) border border-solid border-(--borders) rounded-xl">
          <span className="text-3xl font-semibold text-(--foreground)">{orgs.length}</span>
          <span className="text-xs font-mono text-(--foreground-3)">Organizations</span>
        </div>
      </div>

      <section className="w-[75%] portrait:w-full flex flex-col gap-5">
        <div className="p-2 flex flex-wrap items-center gap-1.5 bg-(--surface-card) border border-solid border-(--borders) rounded-md w-fit">
          {(["projects", "forum", "docs", "announcements", "orgs", "audit"] as Tab[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`px-4 py-1.5 text-xs font-semibold capitalize rounded-md transition cursor-pointer ${
                tab === item ? "bg-(--foreground) text-(--background)" : "text-(--foreground-2) hover:bg-(--surface-hover)"
              }`}
            >
              {item === "orgs" ? "Organizations" : item === "forum" ? "Forum Thread" : item === "audit" ? "Audit Logs" : item}
            </button>
          ))}
        </div>

        {tab === "projects" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(["all", "pending", "approved", "rejected", "deleted"] as ProjectFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setProjectFilter(f)}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold capitalize border transition cursor-pointer ${
                    projectFilter === f
                      ? "border-(--borders) bg-(--foreground) text-(--background)"
                      : "border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground)"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {filteredProjects.length === 0 ? (
              <div className="p-8 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
                No projects in this filter.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredProjects.map((project) => (
                  <div key={project.id} className="p-5 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-(--foreground-3)">{project.organization_name ?? "Org"}</span>
                          <span>•</span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono border border-(--borders-soft) text-(--foreground-2)">
                            {getProjectTypeLabel(project.project_type)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              project.deleted_at
                                ? "bg-(--danger-soft) text-(--danger)"
                                : project.approval_status === "approved"
                                  ? "bg-(--success-soft) text-(--success)"
                                  : project.approval_status === "rejected"
                                    ? "bg-(--danger-soft) text-(--danger)"
                                    : "bg-(--warning-soft) text-(--warning)"
                            }`}
                          >
                            {project.deleted_at ? "Deleted" : project.approval_status}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-(--foreground)">
                          {project.name} <span className="text-xs font-mono text-(--foreground-3)">/{project.slug}</span>
                        </h3>
                        {project.description && <p className="text-xs text-(--foreground-2) max-w-2xl">{project.description}</p>}
                        {project.image_url && <p className="text-[11px] font-mono text-(--foreground-3) truncate max-w-xl">Image: {project.image_url}</p>}
                        {project.deleted_at && (
                          <p className="text-[11px] font-mono text-(--danger)">
                            Deleted {formatRelativeTime(project.deleted_at)}{project.deleted_by_username ? ` by ${project.deleted_by_username}` : ""}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canManageOrgs && !project.deleted_at && (
                          <button
                            type="button"
                            onClick={() => (editingId === project.id ? setEditingId(null) : startEditProject(project))}
                            className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground) cursor-pointer"
                          >
                            {editingId === project.id ? "Cancel" : "Edit"}
                          </button>
                        )}
                        {canManageOrgs && !project.deleted_at && project.approval_status !== "approved" && (
                          <button type="button" disabled={busyId === project.id} onClick={() => handleApproval(project.id, "approved")} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-(--success-soft) text-(--success) cursor-pointer">
                            Approve
                          </button>
                        )}
                        {canManageOrgs && !project.deleted_at && project.approval_status === "pending" && (
                          <button type="button" disabled={busyId === project.id} onClick={() => handleApproval(project.id, "rejected")} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-(--danger-soft) text-(--danger) cursor-pointer">
                            Reject
                          </button>
                        )}
                        {!project.deleted_at && project.approval_status === "approved" && (
                          <Link href={`/docs-editor/${project.slug}`} className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground)">
                            Edit Docs
                          </Link>
                        )}
                        <button type="button" disabled={busyId === project.id} onClick={() => handleToggleProjectDeleted(project, !project.deleted_at)} className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground) cursor-pointer">
                          {project.deleted_at ? "Restore" : "Soft Delete"}
                        </button>
                      </div>
                    </div>

                    {editingId === project.id && canManageOrgs && !project.deleted_at && (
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
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "forum" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="flex flex-col gap-3">
              <h2 className="text-sm font-mono uppercase tracking-[0.16em] text-(--foreground-3)">
                Active Threads ({activeThreads.length})
              </h2>
              {activeThreads.length === 0 ? (
                <div className="p-6 bg-(--surface-card) border border-(--borders-soft) rounded-xl text-xs text-(--foreground-3)">
                  No active threads.
                </div>
              ) : (
                activeThreads.map((t) => (
                  <div key={t.id} className="p-4 flex flex-col gap-2 bg-(--surface-card) border border-(--borders) rounded-xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-(--foreground-3)">
                      <span className="font-semibold text-(--foreground)">{t.project_name ?? "General"}</span>
                      <span>•</span>
                      <span>Posted by {t.author_username}</span>
                      <span>•</span>
                      <span>{STATUS_LABELS[t.status]}</span>
                      <span>•</span>
                      <span>{CATEGORY_LABELS[t.category]}</span>
                    </div>
                    <Link href={`/thread/${t.id}`} className="text-base font-semibold text-(--foreground) hover:text-(--accent-strong)">
                      {t.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button type="button" disabled={busyId === t.id} onClick={() => handleTogglePin(t)} className="px-3 py-1 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) cursor-pointer">
                        {t.is_pinned ? "Unpin" : "Pin"}
                      </button>
                      <button type="button" disabled={busyId === t.id} onClick={() => handleThreadStatus(t, t.status === "closed" ? "open" : "closed")} className="px-3 py-1 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) cursor-pointer">
                        {t.status === "closed" ? "Reopen" : "Close"}
                      </button>
                      <button type="button" disabled={busyId === t.id} onClick={() => handleSoftDeleteThread(t)} className="px-3 py-1 rounded-full text-xs font-semibold bg-(--danger-soft) text-(--danger) cursor-pointer">
                        Soft Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="text-sm font-mono uppercase tracking-[0.16em] text-(--danger)">
                Deleted Threads Archive ({deletedThreads.length})
              </h2>
              {deletedThreads.length === 0 ? (
                <div className="p-6 bg-(--surface-card) border border-(--borders-soft) rounded-xl text-xs text-(--foreground-3)">
                  No deleted threads recorded.
                </div>
              ) : (
                deletedThreads.map((t) => (
                  <div key={t.id} className="p-4 flex flex-col gap-2 bg-(--surface-card) border border-(--danger) rounded-xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-(--foreground-3)">
                      <span className="font-semibold text-(--foreground)">{t.project_name ?? "General"}</span>
                      <span>•</span>
                      <span>Posted by {t.author_username}</span>
                      <span>•</span>
                      <span className="text-(--danger)">Deleted {formatRelativeTime(t.deleted_at)} by {t.deleted_by_username}</span>
                    </div>
                    <h3 className="text-base font-semibold text-(--foreground)">{t.title}</h3>
                    <p className="text-xs text-(--foreground-2) line-clamp-3">{t.body}</p>
                    <div className="pt-1">
                      <button type="button" disabled={busyId === t.id} onClick={() => handleRestoreThread(t)} className="px-3.5 py-1 rounded-full text-xs font-semibold bg-(--success-soft) text-(--success) cursor-pointer">
                        Restore Thread
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "docs" && (
          <div className="flex flex-col gap-3">
            {docs.length === 0 ? (
              <div className="p-8 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
                No documentation articles found.
              </div>
            ) : (
              docs.map((doc) => (
                <div key={doc.id} className="p-4 flex flex-wrap items-center justify-between gap-4 bg-(--surface-card) border border-(--borders) rounded-xl">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-(--foreground-3)">
                      <span className="font-semibold text-(--foreground)">{doc.project_name}</span>
                      <span>•</span>
                      <span>{doc.section}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${doc.published ? "bg-(--success-soft) text-(--success)" : "bg-(--warning-soft) text-(--warning)"}`}>
                        {doc.published ? "Published" : "Draft"}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-(--foreground)">{doc.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {doc.project_slug && (
                      <Link href={`/docs-editor/${doc.project_slug}?article=${doc.slug}`} className="px-3 py-1 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground)">
                        Edit
                      </Link>
                    )}
                    <button type="button" disabled={busyId === doc.id} onClick={() => handleToggleDocPublished(doc)} className="px-3 py-1 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) cursor-pointer">
                      {doc.published ? "Unpublish" : "Publish"}
                    </button>
                    <button type="button" disabled={busyId === doc.id} onClick={() => handleDeleteDoc(doc.id)} className="px-3 py-1 rounded-full text-xs font-semibold bg-(--danger-soft) text-(--danger) cursor-pointer">
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
        
        {tab === "announcements" && (
          canManageOrgs ? (
            <form onSubmit={handlePostAnnouncement} className="p-6 max-w-2xl flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold text-(--foreground)">
                  Post Official POROSIVE Announcement
                </h2>
                <p className="text-xs text-(--foreground-3)">
                  Published as an Official announcement on the selected POROSIVE project topic and delivered to subscribed users&apos; inboxes.
                </p>
              </div>
              {porosiveApprovedProjects.length === 0 ? (
                <p className="text-xs text-(--foreground-3)">No approved POROSIVE projects available yet.</p>
              ) : (
                <>
                  <select
                    value={annProjectId}
                    onChange={(e) => setAnnProjectId(e.target.value)}
                    required
                    className="h-10 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                  >
                    {porosiveApprovedProjects.map((p) => (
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
                    placeholder="Write official announcement details..."
                    className="p-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground) resize-y"
                  />
                  <label className="flex items-center gap-2 text-xs text-(--foreground-2) cursor-pointer">
                    <input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} />
                    <span>Pin announcement at top of forum</span>
                  </label>
                  <button
                    type="submit"
                    disabled={postingAnn}
                    className="relative w-fit px-6 h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
                  >
                    {postingAnn ? "Posting..." : "Publish Announcement"}
                  </button>
                </>
              )}
            </form>
          ) : (
            <div className="p-6 bg-(--surface-card) border border-(--borders-soft) rounded-xl text-xs text-(--foreground-3)">
              Only POROSIVE admins and founders can post official announcements.
            </div>
          )
        )}

        {tab === "orgs" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
            <div className="flex flex-col gap-3">
              {orgs.map((org) => (
                <div key={org.id} className="p-5 flex items-center justify-between gap-4 bg-(--surface-card) border border-(--borders) rounded-xl">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-lg font-semibold text-(--foreground)">{org.name}</h3>
                    <span className="text-xs font-mono text-(--foreground-3)">
                      {org.members_count} members • {org.projects_count} active projects
                    </span>
                  </div>
                  <span className="text-xs font-mono text-(--foreground-3)">
                    {formatRelativeTime(org.created_at)}
                  </span>
                </div>
              ))}
            </div>

            {canManageOrgs ? (
              <form onSubmit={handleCreateOrg} className="p-6 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
                <h2 className="text-lg font-semibold text-(--foreground)">
                  Add Organization &amp; Founder
                </h2>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-(--foreground-2)">Organization Name</label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g. Acme Studio"
                    className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-(--foreground-2)">Founder Username</label>
                  <input
                    type="text"
                    required
                    value={founderUsername}
                    onChange={(e) => setFounderUsername(e.target.value)}
                    placeholder="Existing profile username"
                    className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm text-(--foreground)"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creatingOrg}
                  className="relative h-10 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
                >
                  {creatingOrg ? "Creating..." : "Create Organization"}
                </button>
              </form>
            ) : (
              <div className="p-6 bg-(--surface-card) border border-(--borders-soft) rounded-xl text-xs text-(--foreground-3)">
                Only POROSIVE founders and admins can create new organizations.
              </div>
            )}
          </div>
        )}
        
        {tab === "audit" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Filter audit logs by action, org, actor, or target..."
                className="w-full max-w-md h-10 px-4 rounded-full bg-(--surface-card) border border-(--borders-soft) text-xs text-(--foreground)"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportAuditJson}
                  className="px-4 h-9 rounded-full text-xs font-semibold border border-(--borders) bg-(--background) text-(--foreground) hover:bg-(--surface-hover) cursor-pointer"
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={exportAuditCsv}
                  className="px-4 h-9 rounded-full text-xs font-semibold border border-(--borders) bg-(--background) text-(--foreground) hover:bg-(--surface-hover) cursor-pointer"
                >
                  Export CSV
                </button>
              </div>
            </div>

            {filteredAuditLogs.length === 0 ? (
              <div className="p-8 text-center bg-(--surface-card) border border-(--borders-soft) rounded-xl text-sm text-(--foreground-3)">
                No audit log records found.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredAuditLogs.map((log) => (
                  <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-3 bg-(--surface-card) border border-(--borders-soft) rounded-xl">
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-full font-mono font-semibold bg-(--background) border border-(--borders-soft) text-(--foreground)">
                          {log.action}
                        </span>
                        <span className="font-semibold text-(--foreground-2)">{log.organization_name ?? "Platform"}</span>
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
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}