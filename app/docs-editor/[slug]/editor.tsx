"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/lib/supabase/client";
import type { ProjectDocItem, ProjectItem } from "@/utils/lib/portal";

type Props = {
  project: ProjectItem;
  initialDocs: ProjectDocItem[];
  initialArticleSlug: string | null;
  backHref: string;
};

type SnippetPreset = {
  label: string;
  content: string;
};

const SNIPPETS: SnippetPreset[] = [
  {
    label: "Install",
    content: "\n## Installation\n\n```bash\nnpm install your-package\n```\n",
  },
  {
    label: "API",
    content: "\n## Endpoint\n\n```http\nGET /api/v1/resource\nAuthorization: Bearer <token>\n```\n\n```json\n{\n  \"status\": \"ok\"\n}\n```\n",
  },
  {
    label: "Note",
    content: "\n### Note\n\nImportant detail or requirement goes here.\n",
  },
  {
    label: "Troubleshoot",
    content: "\n## Troubleshooting\n\n### Common issue\n\nDescribe the symptom and the exact command or config fix.\n",
  },
];

function PreviewContent({ content }: { content: string }) {
  const blocks = content.split(/(```[\s\S]*?```)/g);
  return (
    <div className="flex flex-col gap-4 text-sm leading-relaxed text-(--foreground-2)">
      {blocks.map((block, idx) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const code = block.replace(/^```[^\n]*\n?/, "").replace(/```$/, "");
          return (
            <pre key={idx} className="p-4 rounded-xl bg-(--background) border border-(--borders-soft) font-mono text-xs text-(--foreground) overflow-x-auto">
              <code>{code}</code>
            </pre>
          );
        }
        return block
          .split(/\n{2,}/)
          .filter((p) => p.trim().length > 0)
          .map((paragraph, pIdx) => {
            const trimmed = paragraph.trim();
            if (trimmed.startsWith("## ")) {
              return <h2 key={`${idx}-${pIdx}`} className="pt-3 text-2xl font-semibold text-(--foreground)">{trimmed.slice(3)}</h2>;
            }
            if (trimmed.startsWith("### ")) {
              return <h3 key={`${idx}-${pIdx}`} className="pt-2 text-lg font-semibold text-(--foreground)">{trimmed.slice(4)}</h3>;
            }
            return <p key={`${idx}-${pIdx}`} className="whitespace-pre-wrap">{trimmed}</p>;
          });
      })}
    </div>
  );
}

export default function DocsEditorUI({ project, initialDocs, initialArticleSlug, backHref }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [docs, setDocs] = useState<ProjectDocItem[]>(initialDocs);
  const initialSelected = useMemo(() => {
    if (initialArticleSlug) {
      const found = initialDocs.find((d) => d.slug === initialArticleSlug);
      if (found) return found;
    }
    return initialDocs[0] ?? null;
  }, [initialDocs, initialArticleSlug]);

  const [selectedId, setSelectedId] = useState<string | null>(initialSelected?.id ?? null);
  const [title, setTitle] = useState(initialSelected?.title ?? "");
  const [slug, setSlug] = useState(initialSelected?.slug ?? "");
  const [section, setSection] = useState(initialSelected?.section ?? "Getting Started");
  const [summary, setSummary] = useState(initialSelected?.summary ?? "");
  const [content, setContent] = useState(initialSelected?.content ?? "");
  const [sortOrder, setSortOrder] = useState<number>(initialSelected?.sort_order ?? 0);
  const [published, setPublished] = useState<boolean>(initialSelected?.published ?? true);
  const [previewMode, setPreviewMode] = useState(false);
  const [codeLang, setCodeLang] = useState("bash");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function loadDoc(doc: ProjectDocItem | null) {
    setSelectedId(doc?.id ?? null);
    setTitle(doc?.title ?? "");
    setSlug(doc?.slug ?? "");
    setSection(doc?.section ?? "Getting Started");
    setSummary(doc?.summary ?? "");
    setContent(doc?.content ?? "");
    setSortOrder(doc?.sort_order ?? docs.length);
    setPublished(doc?.published ?? true);
    setNotice(null);
  }

  function insertAtCursor(before: string, after = "", placeholder = "") {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  }

  async function handleSave() {
    const cleanTitle = title.trim();
    const cleanSlug = (slug.trim() || cleanTitle).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!cleanTitle || !cleanSlug) {
      setNotice({ type: "err", text: "Title and slug are required!" });
      return;
    }
    setSaving(true);
    setNotice(null);
    const payload = {
      project_id: project.id,
      title: cleanTitle,
      slug: cleanSlug,
      section: section.trim() || "Getting Started",
      summary: summary.trim(),
      content,
      sort_order: Number(sortOrder) || 0,
      published,
      updated_at: new Date().toISOString(),
    };
    const res = selectedId
      ? await supabase.from("project_docs").update(payload).eq("id", selectedId).select("*").single()
      : await supabase.from("project_docs").insert(payload).select("*").single();
    if (res.error || !res.data) {
      setNotice({ type: "err", text: res.error?.message || "Failed to save article." });
    } else {
      const saved = res.data as ProjectDocItem;
      setSlug(saved.slug);
      setSelectedId(saved.id);
      setDocs((prev) => {
        const exists = prev.some((d) => d.id === saved.id);
        const next = exists ? prev.map((d) => (d.id === saved.id ? saved : d)) : [...prev, saved];
        return next.sort((a, b) => a.sort_order - b.sort_order);
      });
      setNotice({ type: "ok", text: "Saved." });
    }
    setSaving(false);
  }

  async function handleDelete() {
    if (!selectedId) return;
    setSaving(true);
    const { error } = await supabase.from("project_docs").delete().eq("id", selectedId);
    if (error) {
      setNotice({ type: "err", text: error.message });
    } else {
      const remaining = docs.filter((d) => d.id !== selectedId);
      setDocs(remaining);
      loadDoc(remaining[0] ?? null);
      setNotice({ type: "ok", text: "Article deleted." });
    }
    setSaving(false);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        handleSave();
      } else if (key === "k" && !previewMode) {
        e.preventDefault();
        insertAtCursor("[", "](https://)", "link text");
      } else if (key === "e" && !previewMode) {
        e.preventDefault();
        insertAtCursor(`\n\`\`\`${codeLang}\n`, "\n```\n", "// code");
      } else if (e.shiftKey && key === "p") {
        e.preventDefault();
        setPreviewMode((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-6 pb-24 overflow-x-hidden">
      <div className="mt-25 px-6 py-6 w-[75%] portrait:w-full flex flex-wrap items-center justify-between gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-mono text-(--foreground-3)">
            <Link href="/docs-editor" className="hover:text-(--foreground)">Docs Editor</Link>
            <span>/</span>
            <span>{project.slug}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-(--foreground)">
            {project.name} Documentation
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/help/${project.slug}`} className="px-4 h-9 flex items-center rounded-full text-xs font-medium border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground)">
            View Live Docs ↗
          </Link>
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="px-4 h-9 rounded-full text-xs font-semibold border border-(--borders-soft) text-(--foreground-2) hover:text-(--foreground) cursor-pointer"
          >
            {previewMode ? "Edit Mode" : "Preview"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="relative px-5 h-9 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) overflow-hidden hoverable cursor-pointer disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save (Ctrl+S)"}
          </button>
        </div>
      </div>

      {notice && (
        <div className={`w-[75%] portrait:w-full px-5 py-2.5 rounded-xl border text-xs font-medium ${notice.type === "err" ? "border-(--danger) bg-(--danger-soft) text-(--danger)" : "border-(--success) bg-(--success-soft) text-(--success)"}`}>
          {notice.text}
        </div>
      )}

      <section className="w-[75%] portrait:w-full grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
        {/* Article List */}
        <aside className="p-4 flex flex-col gap-3 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
          <button
            type="button"
            onClick={() => loadDoc(null)}
            className="w-full h-9 rounded-full text-xs font-semibold text-(--foreground) bg-(--background) border border-(--borders) hoverable relative overflow-hidden cursor-pointer"
          >
            + New Article
          </button>
          <div className="flex flex-col gap-1">
            {docs.map((doc) => {
              const active = doc.id === selectedId;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => loadDoc(doc)}
                  className={`px-3 py-2 rounded-lg text-left flex flex-col gap-0.5 transition cursor-pointer ${
                    active ? "bg-(--foreground) text-(--background)" : "text-(--foreground-2) hover:bg-(--surface-hover)"
                  }`}
                >
                  <span className="text-xs font-semibold truncate">{doc.title}</span>
                  <span className={`text-[10px] font-mono ${active ? "opacity-80" : "text-(--foreground-3)"}`}>
                    {doc.section} • {doc.published ? "Live" : "Draft"}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Editor Workspace */}
        <div className="p-6 flex flex-col gap-4 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!selectedId) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
              }}
              placeholder="Article title"
              className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm font-semibold text-(--foreground)"
            />
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="article-slug"
              className="h-10 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-sm font-mono text-(--foreground)"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="Section (e.g. Getting Started)"
              className="h-9 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-xs text-(--foreground)"
            />
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              placeholder="Sort order"
              className="h-9 px-3 rounded-lg bg-(--background) border border-(--borders-soft) text-xs font-mono text-(--foreground)"
            />
            <label className="h-9 px-3 rounded-lg bg-(--background) border border-(--borders-soft) flex items-center gap-2 text-xs text-(--foreground) cursor-pointer">
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              <span>Published</span>
            </label>
          </div>

          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Short summary shown under article title..."
            className="h-9 px-3.5 rounded-lg bg-(--background) border border-(--borders-soft) text-xs text-(--foreground)"
          />

          {/* QoL tools like headings, code, linker & snippets */}
          {!previewMode && (
            <div className="p-2.5 flex flex-wrap items-center gap-1.5 rounded-lg bg-(--background) border border-(--borders-soft)">
              <button type="button" onClick={() => insertAtCursor("\n## ", "\n", "Heading")} className="px-2.5 py-1 rounded text-xs font-mono border border-(--borders-soft) text-(--foreground) hover:bg-(--surface-hover) cursor-pointer">
                H2
              </button>
              <button type="button" onClick={() => insertAtCursor("\n### ", "\n", "Subheading")} className="px-2.5 py-1 rounded text-xs font-mono border border-(--borders-soft) text-(--foreground) hover:bg-(--surface-hover) cursor-pointer">
                H3
              </button>
              <button type="button" onClick={() => insertAtCursor("`", "`", "code")} className="px-2.5 py-1 rounded text-xs font-mono border border-(--borders-soft) text-(--foreground) hover:bg-(--surface-hover) cursor-pointer">
                `code`
              </button>
              <select
                value={codeLang}
                onChange={(e) => setCodeLang(e.target.value)}
                aria-label="Code block language"
                className="h-7 px-2 rounded text-xs font-mono bg-(--surface-card) border border-(--borders-soft) text-(--foreground)"
              >
                <option value="bash">bash</option>
                <option value="ts">ts</option>
                <option value="json">json</option>
                <option value="sql">sql</option>
              </select>
              <button type="button" title="Ctrl+E" onClick={() => insertAtCursor(`\n\`\`\`${codeLang}\n`, "\n```\n", "// snippet")} className="px-2.5 py-1 rounded text-xs font-mono border border-(--borders-soft) text-(--foreground) hover:bg-(--surface-hover) cursor-pointer">
                Code Block
              </button>
              <button type="button" title="Ctrl+K" onClick={() => insertAtCursor("[", "](https://)", "link label")} className="px-2.5 py-1 rounded text-xs font-mono border border-(--borders-soft) text-(--foreground) hover:bg-(--surface-hover) cursor-pointer">
                Link
              </button>
              <select
                defaultValue=""
                aria-label="Insert internal doc or forum link"
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  insertAtCursor(val);
                  e.target.value = "";
                }}
                className="h-7 px-2 rounded text-xs bg-(--surface-card) border border-(--borders-soft) text-(--foreground)"
              >
                <option value="">Insert Link...</option>
                <option value={`[${project.name} Forum](/forum?topic=${project.slug})`}>Forum: {project.name}</option>
                {docs.map((d) => (
                  <option key={d.id} value={`[${d.title}](/help/${project.slug}?article=${d.slug})`}>
                    Doc: {d.title}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap items-center gap-1 ml-auto">
                {SNIPPETS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => insertAtCursor(s.content)}
                    className="px-2.5 py-1 rounded text-xs font-medium bg-(--accent-soft) text-(--accent-strong) hover:opacity-90 cursor-pointer"
                  >
                    + {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {previewMode ? (
            <div className="min-h-96 p-5 rounded-xl bg-(--background) border border-(--borders-soft)">
              <h2 className="text-2xl font-semibold text-(--foreground) mb-4">{title || "Untitled"}</h2>
              <PreviewContent content={content || "Nothing written yet."} />
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              rows={18}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write documentation using ## Headings, ### Subheadings, and ``` fenced code blocks... (Shortcuts: Ctrl+S save, Ctrl+K link, Ctrl+E code block, Ctrl+Shift+P preview)"
              className="p-4 rounded-xl bg-(--background) border border-(--borders-soft) font-mono text-xs leading-relaxed text-(--foreground) resize-y focus:outline-none focus:border-(--accent-strong)"
            />
          )}

          <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-(--borders-soft)">
            <span className="p-1 text-xs font-mono text-(--foreground-3) border border-(--borders-soft) rounded">
              Shortcuts
            </span>
            <span className="p-1 text-xs font-mono text-(--foreground-3) border border-(--borders-soft) rounded">
              Ctrl+S save
            </span>
            <span className="p-1 text-xs font-mono text-(--foreground-3) border border-(--borders-soft) rounded">
              Ctrl+K link
            </span>
            <span className="p-1 text-xs font-mono text-(--foreground-3) border border-(--borders-soft) rounded">
              Ctrl+E code
            </span>
            <span className="p-1 text-xs font-mono text-(--foreground-3) border border-(--borders-soft) rounded">
              Ctrl+Shift+P preview
            </span>
            {selectedId && (
              <button type="button" disabled={saving} onClick={handleDelete} className="ml-auto text-xs font-semibold text-(--danger) hover:underline cursor-pointer">
                Delete Article
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
