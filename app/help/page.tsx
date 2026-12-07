import type { Metadata } from "next";
import { createClient } from "@/utils/lib/supabase/server";
import { fetchPublicProjects, fetchPublishedDocs } from "@/utils/lib/portal";
import HelpPageUI from "./help";

export const metadata: Metadata = {
  title: "Documentation hub",
  description:
    "Product documentation and guides hub released to this platforms.",
};

export default async function HelpPage() {
  const supabase = await createClient();
  const [projects, { docs, schemaReady }] = await Promise.all([
    fetchPublicProjects(supabase),
    fetchPublishedDocs(supabase),
  ]);
  return (
    <HelpPageUI
      projects={projects}
      docs={docs}
      docsSchemaReady={schemaReady}
    />
  );
}
