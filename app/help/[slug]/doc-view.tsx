"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { getProjectTypeLabel, type ProjectDocItem, type ProjectItem } from "@/utils/lib/portal";

type Props = {
  project: ProjectItem;
  allProjects: ProjectItem[];
  docs: ProjectDocItem[];
  initialArticleSlug: string | null;
};

function DocContent({ content }: { content: string }) {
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
              return (
                <h2 key={`${idx}-${pIdx}`} className="pt-4 text-2xl font-semibold tracking-tight text-(--foreground)">
                  {trimmed.slice(3)}
                </h2>
              );
            }
            if (trimmed.startsWith("### ")) {
              return (
                <h3 key={`${idx}-${pIdx}`} className="pt-2 text-lg font-semibold tracking-tight text-(--foreground)">
                  {trimmed.slice(4)}
                </h3>
              );
            }
            return (
              <p key={`${idx}-${pIdx}`} className="whitespace-pre-wrap">
                {trimmed}
              </p>
            );
          });
      })}
    </div>
  );
}

export default function ProjectDocView({ project, allProjects, docs, initialArticleSlug }: Props) {
  const [activeSlug, setActiveSlug] = useState<string | null>(initialArticleSlug);
  const groupedSections = useMemo(() => {
    const map = new Map<string, ProjectDocItem[]>();
    for (const doc of docs) {
      const section = doc.section || "General";
      const list = map.get(section) ?? [];
      list.push(doc);
      map.set(section, list);
    }
    return Array.from(map.entries());
  }, [docs]);
  const activeIndex = useMemo(() => {
    if (!activeSlug) return 0;
    const found = docs.findIndex((d) => d.slug === activeSlug);
    return found >= 0 ? found : 0;
  }, [docs, activeSlug]);
  const activeDoc = docs[activeIndex] ?? null;
  const prevDoc = activeIndex > 0 ? docs[activeIndex - 1] : null;
  const nextDoc = activeIndex >= 0 && activeIndex < docs.length - 1 ? docs[activeIndex + 1] : null;

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center pb-24 overflow-x-hidden">
      <div className="mt-24 px-4 w-[75%] portrait:w-full flex flex-col gap-6">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-(--foreground-3)">
          <Link href="/portal" className="hover:text-(--foreground)">
            Help Portal
          </Link>
          <span>/</span>
          <Link href="/help" className="hover:text-(--foreground)">
            Documentation
          </Link>
          <span>/</span>
          <span className="text-(--foreground)">{project.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
          <aside className="lg:sticky lg:top-24 p-5 flex flex-col gap-5 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-(--foreground-3)">
                  /{project.slug}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-(--borders-soft) text-(--foreground-2)">
                  {getProjectTypeLabel(project.project_type)}
                </span>
              </div>
              <h2 className="text-xl font-semibold text-(--foreground)">
                {project.name}
              </h2>
            </div>

            {groupedSections.length > 0 ? (
              <div className="flex flex-col gap-4">
                {groupedSections.map(([section, items]) => (
                  <div key={section} className="flex flex-col gap-1">
                    <span className="text-xs font-mono uppercase tracking-[0.14em] text-(--foreground-3)">
                      {section}
                    </span>
                    {items.map((doc) => {
                      const isActive = activeDoc?.id === doc.id;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setActiveSlug(doc.slug)}
                          className={`px-3 py-1.5 rounded-lg text-left text-xs font-medium transition cursor-pointer ${
                            isActive
                              ? "bg-(--foreground) text-(--background)"
                              : "text-(--foreground-2) hover:bg-(--surface-hover) hover:text-(--foreground)"
                          }`}
                        >
                          {doc.title}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-(--foreground-3)">
                No published articles yet.
              </p>
            )}

            <div className="pt-4 border-t border-(--borders-soft) flex flex-col gap-2">
              <Link href={`/forum?topic=${project.slug}`} className="text-xs font-semibold text-(--accent-strong) hover:underline">
                {project.name} Support Forum →
              </Link>
              {project.repo_url && (
                <a href={project.repo_url} target="_blank" rel="noreferrer" className="text-xs text-(--foreground-3) hover:text-(--foreground)">
                  Source Repository ↗
                </a>
              )}
              {allProjects.length > 1 && (
                <Link href="/help" className="text-xs text-(--foreground-3) hover:text-(--foreground)">
                  ← All Projects
                </Link>
              )}
            </div>
          </aside>

          <article className="p-6 sm:p-10 flex flex-col gap-6 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) min-w-0">
            {activeDoc ? (
              <>
                <header className="pb-5 border-b border-(--borders-soft) flex flex-col gap-2">
                  <span className="text-xs font-mono uppercase tracking-[0.16em] text-(--foreground-3)">
                    {activeDoc.section}
                  </span>
                  <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-(--foreground)">
                    {activeDoc.title}
                  </h1>
                  {activeDoc.summary && (
                    <p className="text-base text-(--foreground-2)">
                      {activeDoc.summary}
                    </p>
                  )}
                  <p className="text-xs font-mono text-(--foreground-3)">
                    Updated {new Date(activeDoc.updated_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  </p>
                </header>

                <DocContent content={activeDoc.content} />

                {(prevDoc || nextDoc) && (
                  <div className="pt-6 mt-4 border-t border-(--borders-soft) flex flex-wrap items-center justify-between gap-3">
                    {prevDoc ? (
                      <button
                        type="button"
                        onClick={() => setActiveSlug(prevDoc.slug)}
                        className="px-4 py-2 rounded-lg border border-(--borders-soft) text-xs font-medium text-(--foreground-2) hover:border-(--borders) hover:text-(--foreground) cursor-pointer"
                      >
                        ← {prevDoc.title}
                      </button>
                    ) : (
                      <span />
                    )}
                    {nextDoc && (
                      <button
                        type="button"
                        onClick={() => setActiveSlug(nextDoc.slug)}
                        className="px-4 py-2 rounded-lg border border-(--borders-soft) text-xs font-medium text-(--foreground-2) hover:border-(--borders) hover:text-(--foreground) cursor-pointer"
                      >
                        {nextDoc.title} →
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col gap-4">
                <span className="text-xs font-mono uppercase tracking-[0.16em] text-(--foreground-3)">
                  Project Overview
                </span>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-(--foreground)">
                  {project.name}
                </h1>
                <p className="text-base leading-relaxed text-(--foreground-2)">
                  {project.description || `${project.name} documentation will appear here soon.`}
                </p>
              </div>
            )}

            <div className="mt-4 p-5 rounded-xl bg-(--background) border border-(--borders-soft) flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-(--foreground)">
                  Need specific help with {project.name}?
                </p>
                <p className="text-xs text-(--foreground-3)">
                  Open a support thread in the forum so maintainers and community members can assist.
                </p>
              </div>
              <Link
                href={`/forum?topic=${project.slug}&new=1`}
                className="relative px-5 h-10 flex items-center justify-center text-xs font-semibold text-(--foreground) bg-(--surface-card) border border-(--borders) rounded-full overflow-hidden hoverable"
              >
                Ask a Question →
              </Link>
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}
