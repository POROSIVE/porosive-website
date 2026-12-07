import type { Metadata } from "next";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchPublicProjects } from "@/utils/lib/portal";
import ProjectPage from "./project";

export const metadata: Metadata = {
  title: "Project",
  description: "List of projects worked on by POROSIVE",
};
type Repo = { name: string };

export default async function Projects() {
  const supabase = await createClient();
  const [reposRes, porosiveProjects] = await Promise.all([
    fetch("https://api.github.com/orgs/POROSIVE/repos?per_page=100&type=public", { cache: "no-store" }),
    fetchPublicProjects(supabase, "POROSIVE"),
  ]);
  const rawRepos = reposRes.ok ? await reposRes.json() : [];
  const repos: Repo[] = Array.isArray(rawRepos) ? rawRepos : [];
  const commitCounts = await Promise.all(
    repos.map(async (repo) => {
      const statsRes = await fetch(`https://api.github.com/repos/POROSIVE/${repo.name}/stats/participation`, { cache: "no-store" });
      const stats = statsRes.ok ? await statsRes.json() : null;
      if (!stats?.all) return 10;
      return stats.all.reduce((a: number, b: number) => a + b, 0);
    })
  );
  const totalCommits = commitCounts.reduce((a, b) => a + b, 0);
  return <ProjectPage totalCommits={totalCommits} repoCount={repos.length} projects={porosiveProjects} />;
}
