import type { Metadata } from "next";
import Link from "next/link";
import { Do, SignUpForm } from "@/client/account-forms";
import { db } from "@/server/db";
import { pageUser } from "@/server/page";

export const metadata: Metadata = { title: "Join a workspace", referrer: "no-referrer", robots: "noindex" };

export default async function Page({ params }: PageProps<"/invite/[id]">) {
  const { id } = await params;
  const who = await pageUser();
  const row = db().prepare(`select i.email, i.status, i.expiresAt, o.name as workspace, (select 1 from user where email = i.email) as known
    from invitation i join organization o on o.id = i.organizationId where i.id = ?`).get(id) as { email: string; status: string; expiresAt: string; workspace: string; known: number | null } | undefined;
  if (!row || row.status !== "pending" || new Date(row.expiresAt) < new Date())
    return <main><h1>This invitation can no longer be used</h1><p>Ask the person who sent it for a new one.</p><p><Link href="/app">Go to your workspace</Link></p></main>;
  const me = who && !who.user.isAnonymous ? who.user : null;
  return (
    <main>
      <h1>Join {row.workspace}</h1>
      {me?.email === row.email
        ? <Do path="/api/auth/organization/accept-invitation" body={{ invitationId: id }} then="/app">Join</Do>
        : me
          ? <><p>You are signed in as {me.email}, but this invitation is for {row.email}.</p><Do path="/api/auth/sign-out">Sign out</Do></>
          : row.known
            ? <p>This invitation is for {row.email}. <Link href={`/sign-in?invite=${id}`}>Sign in to join</Link></p>
            : <SignUpForm invite={id} email={row.email} />}
    </main>
  );
}
