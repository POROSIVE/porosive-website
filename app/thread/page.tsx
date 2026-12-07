import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";

export const metadata: Metadata = {
  title: {
    default: "Forum thread",
    template: "Forum / %s",
  },
  description: "forum thread discussion",
};
type PageProps = {
  searchParams: Promise<{ id?: string }>;
};

export default async function ThreadIndexPage({ searchParams }: PageProps) {
  const params = await searchParams;
  if (params.id) {
    redirect(`/thread/${params.id}`);
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("forum_threads")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (data?.id) {
    redirect(`/thread/${data.id}`);
  }
  redirect("/forum");
}
