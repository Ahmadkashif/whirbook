import type { Metadata } from "next";
import Link from "next/link";
import { Tag } from "@/client/view";
import { track } from "@/product/desk";
import { FINDINGS, PARTS } from "@/product/types";
import { many, shortDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "What was found" };
export default async function Page() {
  const ws = await pageWorkspace(), { rows, left, list } = track(ws), any = rows.some((r) => r.opened);
  return (
    <>
      <div className="head"><h1>What was found</h1>{list.length > 0 && <a className="button second" href="/api/results" download>Download as a table</a>}</div>
      <p className="lead">Your own calls beside what was inside. This is the only real test of them.</p>
      {any ? <div className="tallies">{rows.map((r) => <div key={r.grade}><p><Tag grade={r.grade} /></p>{r.opened ? <><p>Of {many(r.opened, "spindle")} opened after a call like this, <b>{r.bearing} had bearing damage</b>{r.other ? `, ${r.other} another fault` : ""}{r.nothing ? `, ${r.nothing} nothing wrong` : ""}.</p><p className="pegs" aria-hidden="true">{[...Array(r.bearing).fill("bearing"), ...Array(r.other).fill("other"), ...Array(r.nothing).fill("nothing")].map((k, i) => <i key={i} className={k} />)}</p></> : <p>None opened yet.</p>}</div>)}</div>
        : <p>Nothing yet. When a spindle is opened, write down what was inside on the machine&apos;s page. Then this page shows how often your calls were right.</p>}
      {any && <p className="note-small">Counts, not percentages, because they are few. Spindles called Fine are seldom opened, so misses can stay unseen.{left > 0 && ` ${many(left, "opening")} without a graded call or a known finding ${left === 1 ? "is" : "are"} left out.`}</p>}
      {list.length > 0 && <div className="wide" tabIndex={0} role="region" aria-label="All openings"><table><thead><tr><th scope="col">Opened</th><th scope="col">Machine</th><th scope="col">Call before</th><th scope="col">Found</th><th scope="col">Note</th></tr></thead><tbody>{list.map(({ o, m, v }) => <tr key={o.id}><td>{shortDay(o.day)}</td><th scope="row"><Link href={`/app/machines/${m.id}`}>{m.name}</Link><small>{m.customer}</small></th><td>{v?.grade ? <Tag grade={v.grade} /> : "None"}</td><td>{FINDINGS[o.finding]}{o.part && <small>{o.part in PARTS ? PARTS[o.part as keyof typeof PARTS] : "several parts"}</small>}</td><td>{o.note}</td></tr>)}</tbody></table></div>}
    </>
  );
}
