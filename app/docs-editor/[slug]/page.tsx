import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchPublicProjects, type ProjectDocItem } from "@/utils/lib/portal";
import { fetchUserMemberships, getPorosiveMembership } from "@/utils/lib/admin";
import DocsEditorUI from "./editor";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ article?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Docs Editor / ${slug}`,
    description: "",
  };
}

export default async function ProjectDocsEditorPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [memberships, approvedProjects] = await Promise.all([
    fetchUserMemberships(supabase, user.id),
    fetchPublicProjects(supabase),
  ]);
  const project = approvedProjects.find((p) => p.slug === slug);
  if (!project) notFound();
  const porosive = getPorosiveMembership(memberships);
  const canEdit = Boolean(
    porosive ||
    memberships.some(
      (m) =>
        m.organization_id === project.organization_id &&
        ["founder", "owner", "admin", "developer"].includes(m.role.toLowerCase())
    )
  );
  if (!canEdit) redirect("/studio");
  const { data: docs } = await supabase
    .from("project_docs")
    .select("id, project_id, slug, title, summary, section, content, sort_order, published, created_at, updated_at")
    .eq("project_id", project.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  return (
    <DocsEditorUI
      project={project}
      initialDocs={(docs ?? []) as ProjectDocItem[]}
      initialArticleSlug={query.article ?? null}
      backHref={porosive ? "/admin" : "/studio"}
    />
  );
}
