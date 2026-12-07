"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Fades from "@/components/FadeIn";
import { useSettings } from "@/components/settings_provider";
import { getProjectTypeLabel, type ProjectDocItem, type ProjectItem } from "@/utils/lib/portal";

type Props = {
  projects: ProjectItem[];
  docs: ProjectDocItem[];
  docsSchemaReady: boolean;
};

export default function HelpPageUI({ projects, docs, docsSchemaReady }: Props) {
  const { settings } = useSettings();
  const theme = settings.appearance.theme;
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const docsByProject = useMemo(() => {
    const map = new Map<string, ProjectDocItem[]>();
    for (const doc of docs) {
      const list = map.get(doc.project_id) ?? [];
      list.push(doc);
      map.set(doc.project_id, list);
    }
    return map;
  }, [docs]);
  const projectTypes = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      if (p.project_type) set.add(p.project_type.toLowerCase());
    }
    return ["all", ...Array.from(set)];
  }, [projects]);
  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (typeFilter !== "all" && project.project_type.toLowerCase() !== typeFilter) {
        return false;
      }
      if (!q) return true;
      const projectDocs = docsByProject.get(project.id) ?? [];
      return (
        project.name.toLowerCase().includes(q) ||
        project.slug.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q) ||
        projectDocs.some(
          (d) =>
            d.title.toLowerCase().includes(q) ||
            d.summary.toLowerCase().includes(q) ||
            d.section.toLowerCase().includes(q)
        )
      );
    });
  }, [projects, docsByProject, query, typeFilter]);

  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center gap-12 pb-24 overflow-x-hidden">
      <section className="mt-[12vh] px-4 w-[75%] portrait:w-full flex portrait:flex-col items-center justify-between gap-8">
        <div className="mt-[4vh] max-w-[65%] portrait:max-w-full flex flex-col gap-5">
          <Fades delay={60}>
            <h1 className="text-7xl portrait:text-5xl font-semibold leading-tight tracking-tight text-(--foreground)">
              Documentation Hub
            </h1>
          </Fades>
          <Fades delay={120}>
            <p className="max-w-xl text-lg font-medium leading-relaxed text-(--foreground-2)">
              Reference guides, setup instructions, and API notes for every registered project in this platform.
            </p>
          </Fades>
          <Fades delay={180}>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects or documentation articles..."
                className="w-full max-w-md h-12 px-5 rounded-full bg-(--surface-card) border border-solid border-(--borders) text-sm text-(--foreground) placeholder:text-(--foreground-3) focus:outline-none focus:border-(--accent-strong)"
              />
              <Link
                href="/forum"
                className="relative px-6 h-12 flex items-center justify-center text-sm font-medium text-(--foreground-2) bg-(--background) border border-solid border-(--borders-soft) rounded-full overflow-hidden hoverable"
              >
                Browse Forum
              </Link>
            </div>
          </Fades>
        </div>

        <Fades delay={220} className="max-w-[32%] portrait:max-w-full w-60 h-60 aspect-square relative rounded-xl border border-(--borders) overflow-hidden">
          <Image
            className={`${theme === "dark" ? "" : "invert"} w-full h-full object-cover`}
            src="/contoour.png"
            alt="POROSIVE documentation mark"
            width={240}
            height={240}
            priority
          />
        </Fades>
      </section>

      <section className="px-4 w-[75%] portrait:w-full flex flex-col gap-6">
        {projectTypes.length > 2 && (
          <div className="flex flex-wrap items-center gap-2">
            {projectTypes.map((type) => {
              const active = typeFilter === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-(--foreground) text-(--background)"
                      : "border border-(--borders-soft) text-(--foreground-2) hover:border-(--borders) hover:text-(--foreground)"
                  }`}
                >
                  {type === "all" ? "All Projects" : getProjectTypeLabel(type)}
                </button>
              );
            })}
          </div>
        )}

        {!docsSchemaReady && (
          <div className="p-5 rounded-xl border border-(--warning) bg-(--warning-soft) text-sm text-(--foreground)">
            <p className="font-semibold">
              Custom documentation table is not initialized yet.
            </p>
          </div>
        )}

        {filteredProjects.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-3 bg-(--surface-card) border border-(--borders) rounded-xl shadow-(--drop)">
            <p className="text-lg font-semibold text-(--foreground)">
              {projects.length === 0 ? "No enabled projects found in database yet." : "Nothing matches your search."}
            </p>
            <p className="max-w-md text-sm text-(--foreground-3)">
              {projects.length === 0
                ? "Were experiencing an issue here, please refresh the page or retry later."
                : "Try another keyword or clear your filter."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => {
              const projectDocs = docsByProject.get(project.id) ?? [];
              return (
                <article
                  key={project.id}
                  className="relative p-6 flex flex-col justify-between gap-5 bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop) hover:-translate-1.5 hover:shadow-(--drop-h) transition duration-150 ease-in-out"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-(--foreground-3)">
                        /{project.slug}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-mono border border-(--borders-soft) text-(--foreground-2)">
                        {getProjectTypeLabel(project.project_type)}
                      </span>
                    </div>
                    <Link
                      href={`/help/${project.slug}`}
                      className="text-2xl font-semibold tracking-tight text-(--foreground) hover:text-(--accent-strong) transition"
                    >
                      {project.name}
                    </Link>
                    <p className="text-sm leading-relaxed text-(--foreground-2)">
                      {project.description || `Official documentation, guides, and troubleshooting reference for ${project.name}.`}
                    </p>

                    {projectDocs.length > 0 && (
                      <ul className="pt-2 border-t border-(--borders-soft) flex flex-col gap-1.5">
                        {projectDocs.slice(0, 3).map((doc) => (
                          <li key={doc.id}>
                            <Link
                              href={`/help/${project.slug}?article=${doc.slug}`}
                              className="text-xs text-(--foreground-2) hover:text-(--accent-strong) transition flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{doc.title}</span>
                              <span className="text-(--foreground-3) shrink-0">→</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-3 border-t border-(--borders-soft) flex items-center justify-between gap-2">
                    <Link
                      href={`/help/${project.slug}`}
                      className="text-xs font-semibold text-(--foreground) hover:text-(--accent-strong) transition"
                    >
                      Open Docs ({projectDocs.length}) →
                    </Link>
                    <Link
                      href={`/forum?topic=${project.slug}`}
                      className="text-xs text-(--foreground-3) hover:text-(--foreground) transition"
                    >
                      Browse topic →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
