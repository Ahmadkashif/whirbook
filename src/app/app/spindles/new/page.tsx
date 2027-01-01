import type { Metadata } from "next";
import Link from "next/link";
import { SpindleForm } from "@/client/desk";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a spindle" };
export default async function Page() { await pageWorkspace(); return <><p className="crumb"><Link href="/app/spindles">Spindles</Link></p><h1>Add a spindle</h1><SpindleForm /></>; }
