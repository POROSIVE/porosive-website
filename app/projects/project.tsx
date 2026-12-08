"use client";
import Image from "next/image";
import Link from "next/link";
import { getProjectTypeLabel, type ProjectItem } from "@/utils/lib/portal";

type Props = {
  totalCommits: number;
  repoCount: number;
  projects: ProjectItem[];
};

export default function ProjectPage({ totalCommits, repoCount, projects }: Props) {
  return (
    <main className="p-3.5 w-full portrait:max-w-[100vh] min-h-lvh flex flex-col items-center justify-center bg-(--background) gap-0.5 pb-24 overflow-x-hidden">
      <div className="relative mt-16 px-4 w-[75%] portrait:w-full">
        {projects.length === 0 ? (
          <div className="p-10 text-center bg-(--surface-card) border border-solid border-(--borders) rounded-xl shadow-(--drop)">
            <p className="text-base font-semibold text-(--foreground)">
              No POROSIVE projects found in the database yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project.id}
                className="relative px-5 py-5 min-h-56 flex flex-col justify-between bg-(--surface-card) shadow-(--drop) hover:-translate-1.5 hover:shadow-(--drop-h) transition duration-150 ease-in-out border border-solid border-(--borders) rounded-xl overflow-hidden"
              >
                {project.image_url ? (
                  <img
                    className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                    src={project.image_url}
                    alt={project.name}
                  />
                ) : (
                <Image
                  className="absolute inset-0 max-w-full max-h-full object-cover opacity-10 pointer-events-none"
                  src="/prsvlogo.png"
                  alt="prsv logo"
                  width={700}
                  height={700}
                  priority
                />
                )}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono border border-(--borders-soft) text-(--foreground-2) bg-(--background)">
                    {getProjectTypeLabel(project.project_type)}
                  </span>
                  {project.repo_url && (
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-mono text-(--foreground-3) hover:text-(--foreground)"
                    >
                      Repo ↗
                    </a>
                  )}
                </div>
                <div className="relative z-10 mt-auto pt-8 flex flex-col gap-1.5">
                  <Link
                    href={`/help/${project.slug}`}
                    className="text-3xl font-semibold tracking-tight text-(--foreground) hover:text-(--accent-strong) transition"
                  >
                    {project.name}
                  </Link>
                  <p className="text-xs font-bold text-(--foreground-2) line-clamp-2">
                    {project.description || "POROSIVE project"}
                  </p>
                  <div className="pt-2 flex items-center gap-4 text-xs text-(--foreground-3)">
                    <Link href={`/help/${project.slug}`} className="hover:text-(--foreground)">
                      Docs →
                    </Link>
                    <Link href={`/forum?topic=${project.slug}`} className="hover:text-(--foreground)">
                      Forum →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-24 px-4 w-[75%] portrait:w-full grid grid-cols-2 lg:grid-cols-4 items-center justify-between gap-6">
        <div className="py-10 flex flex-col items-center justify-center gap-4 overflow-hidden text-center">
          <h2 className="text-7xl portrait:text-5xl font-semibold leading-15 tracking-tight text-(--foreground)">
            {totalCommits}+
          </h2>
          <p className="text-xl font-bold text-(--foreground-2)">
            Github Commit
          </p>
        </div>
        <div className="py-10 flex flex-col items-center justify-center gap-4 overflow-hidden text-center">
          <h2 className="text-7xl portrait:text-5xl font-semibold leading-15 tracking-tight text-(--foreground)">
            {projects.length}
          </h2>
          <p className="text-xl font-bold text-(--foreground-2)">
            Active Projects
          </p>
        </div>
        <div className="py-10 flex flex-col items-center justify-center gap-4 overflow-hidden text-center">
          <h2 className="text-7xl portrait:text-5xl font-semibold leading-15 tracking-tight text-(--foreground)">
            {repoCount}
          </h2>
          <p className="text-xl font-bold text-(--foreground-2)">
            Open Source Projects
          </p>
        </div>
        <div className="py-10 flex flex-col items-center justify-center gap-4 overflow-hidden text-center">
          <h2 className="text-7xl portrait:text-5xl font-semibold leading-15 tracking-tight text-(--foreground)">
            100%
          </h2>
          <p className="text-xl font-bold text-(--foreground-2)">
            Code Transparency
          </p>
        </div>
      </div>
    </main>
  );
}
