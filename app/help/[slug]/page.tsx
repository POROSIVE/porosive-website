import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchPublicProjects, fetchPublishedDocs } from "@/utils/lib/portal";
import ProjectDocView from "./doc-view";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ article?: string }>;
};
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const projects = await fetchPublicProjects(supabase);
  const project = projects.find((p) => p.slug === slug);
  return {
    title: project ? `${project.name} Docs` : "Documentation",
    description: project?.description || " ",
  };
}

export default async function ProjectDocsPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const projects = await fetchPublicProjects(supabase);
  const project = projects.find((p) => p.slug === slug);
  if (!project) {
    notFound();
  }
  const { docs } = await fetchPublishedDocs(supabase, project.id);
  return (
    <ProjectDocView
      project={project}
      allProjects={projects}
      docs={docs}
      initialArticleSlug={query.article ?? docs[0]?.slug ?? null}
    />
  );
}
