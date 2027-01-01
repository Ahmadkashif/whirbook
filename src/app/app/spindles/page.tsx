import type { Metadata } from "next";
import Link from "next/link";
import { orders, parts } from "@/engine/bearing";
import { type Fitted, type MachineRow, PARTS, PLACES, type SpindleRow } from "@/product/types";
import { many } from "@/product/words";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Spindles" };
export default async function Page() {
  const ws = await pageWorkspace(), all = ws.data.list<SpindleRow>("spindle", { order: "maker" }), machines = ws.data.list<MachineRow>("machine", { limit: 5000 });
  return (
    <>
      <div className="head"><h1>Spindles</h1><Link className="button" href="/app/spindles/new">Add a spindle</Link></div>
      <p>Each model once, with the sizes of its bearings. From these we work out how often a damaged spot would knock.</p>
      {!all.length && <p>None yet.</p>}
      {all.map((s) => { const bs = JSON.parse(s.bearings) as Fitted[], n = machines.filter((m) => m.spindle_id === s.id).length; return (
        <section key={s.id} aria-label={`${s.maker} ${s.model}`} className="model"><div className="head"><h2>{s.maker} {s.model}</h2><Link href={`/app/spindles/${s.id}`}>Change<span className="sr"> {s.model}</span></Link></div>
          <p>{[many(n, "machine"), s.max_rpm && `up to ${s.max_rpm.toLocaleString("en-US")} rpm`, s.source && `sizes from: ${s.source}`].filter(Boolean).join(", ")}</p>
          {bs.length ? <div className="wide" tabIndex={0} role="region" aria-label={`Bearings of ${s.model}`}><table><thead><tr><th scope="col">Bearing</th><th scope="col">Sizes</th>{parts.map((p) => <th key={p} scope="col">Knocks a turn, {PARTS[p]}</th>)}</tr></thead><tbody>{bs.map((b) => <tr key={b.place}><th scope="row">{PLACES[b.place]}<small>{b.name}</small></th><td>{b.rollers} of {b.rollerMm} mm on {b.pitchMm} mm, {b.angleDeg}&deg;</td>{parts.map((p) => <td key={p}>{orders(b)[p].toFixed(2)}</td>)}</tr>)}</tbody></table></div>
            : <p className="note">No bearing sizes yet. Only levels are compared, and &quot;Look inside soon&quot; can&apos;t come up. <Link href={`/app/spindles/${s.id}`}>Fill in the sizes</Link></p>}</section>); })}
    </>
  );
}
