import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { SpindleForm } from "@/client/desk";
import type { SpindleRow } from "@/product/types";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Change a spindle" };
export default async function Page({ params }: PageProps<"/app/spindles/[id]">) {
  const ws = await pageWorkspace(), s = ws.data.find<SpindleRow>("spindle", (await params).id);
  if (!s) notFound();
  return <><p className="crumb"><Link href="/app/spindles">Spindles</Link></p><h1>{s.maker} {s.model}</h1><p>New sizes take effect on open visits and on the past they are compared with. Calls that were already made stay as they were.</p><SpindleForm s={s} /><section className="end"><Do path={`/api/spindles/${s.id}`} method="DELETE" confirm="Delete this spindle model?" then="/app/spindles">Delete</Do></section></>;
}
