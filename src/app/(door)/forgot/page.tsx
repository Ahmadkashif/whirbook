import type { Metadata } from "next";
import { ForgotForm } from "@/client/account-forms";
export const metadata: Metadata = { title: "Reset your password" };
export default function Page() { return <main><h1>Reset your password</h1><ForgotForm /></main>; }
