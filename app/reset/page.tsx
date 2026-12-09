import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/lib/supabase/server";
import ResetPassUI from "./reset";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "",
};
export default async function ResetPassPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <ResetPassUI userEmail={user.email ?? ""} />;
}