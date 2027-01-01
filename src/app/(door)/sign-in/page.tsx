import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/client/account-forms";
export const metadata: Metadata = { title: "Sign in" };
export default async function Page({ searchParams }: PageProps<"/sign-in">) {
  const { invite, reset } = await searchParams;
  const next = typeof invite === "string" && /^[\w-]+$/.test(invite) ? `/invite/${invite}` : "/app";
  return (
    <main>
      <h1>Sign in</h1>
      {reset && <p role="status">Your new password is saved. Sign in with it.</p>}
      <SignInForm next={next} />
      <p><Link href="/forgot">Forgot your password?</Link></p>
      <p>New here? <Link href="/sign-up">Create account</Link></p>
    </main>
  );
}
