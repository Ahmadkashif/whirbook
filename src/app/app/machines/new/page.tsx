import type { Metadata } from "next";
import Link from "next/link";
import { MachineForm } from "@/client/desk";
import type { MachineRow, RoutineRow, SpindleRow } from "@/product/types";
import { today } from "@/server/zone";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a machine" };
export default async function Page() {
  const ws = await pageWorkspace(), spindles = ws.data.list<SpindleRow>("spindle", { order: "maker" }), routines = ws.data.list<RoutineRow>("routine", { where: { retired: 0 } });
  return <><p className="crumb"><Link href="/app">Machines</Link></p><h1>Add a machine</h1>
    {!spindles.length || !routines.length ? <p className="note">First add {!spindles.length && <Link href="/app/spindles/new">a spindle model</Link>}{!spindles.length && !routines.length && " and "}{!routines.length && <Link href="/app/routines#routines">a routine</Link>}.</p>
      : <MachineForm today={today(ws)} spindles={spindles.map((s) => [s.id, `${s.maker} ${s.model}`])} routines={routines.map((r) => [r.id, r.name])} customers={[...new Set(ws.data.list<MachineRow>("machine", { limit: 5000 }).map((m) => m.customer))]} />}</>;
}
