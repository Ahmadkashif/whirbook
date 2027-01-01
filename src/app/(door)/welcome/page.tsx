import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WorkspaceForm } from "@/client/account-forms";
import { pageUser } from "@/server/page";
export const metadata: Metadata = { title: "Set up your workspace" };
export default async function Page() {
  if (!(await pageUser())) redirect("/sign-in");
  return <main><h1>Set up your workspace</h1><p>Were you invited? Open the link in your invitation instead.</p><WorkspaceForm /></main>;
}
