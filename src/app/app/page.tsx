import type { Metadata } from "next";
import Link from "next/link";
import { Tag } from "@/client/view";
import { board, type Card, track } from "@/product/desk";
import { MEANS } from "@/product/types";
import { many, shortDay } from "@/product/words";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Machines" };
const rank = { look: 0, watch: 1, cannot: 2, "no-past": 3, fine: 4 } as const;
const order = (c: Card) => (c.open ? -1 : c.grade ? rank[c.grade] : 5);
export default async function Page({ searchParams }: PageProps<"/app">) {
  const ws = await pageWorkspace(), all = board(ws), { q, show } = await searchParams, find = typeof q === "string" ? q.trim().toLowerCase().slice(0, 80) : "";
  if (!all.length) return <Start spindle={ws.data.count("spindle") > 0} routine={ws.data.count("routine") > 0} sensor={ws.data.count("sensor") > 0} />;
  const open = all.filter((c) => c.open), due = all.filter((c) => !c.open && c.late >= 0), kinds = { all, decide: open, due } as const, kind = typeof show === "string" && show in kinds ? (show as keyof typeof kinds) : "all";
  const rows = kinds[kind].filter((c) => !find || [c.m.name, c.m.customer, c.m.serial, c.m.make, c.spindle.model].some((t) => t.toLowerCase().includes(find))).sort((a, b) => order(a) - order(b) || b.late - a.late), look = track(ws).rows[0]!;
  const by = new Map<string, Card[]>(); for (const c of rows) by.set(c.m.customer, [...(by.get(c.m.customer) ?? []), c]);
  return (
    <>
      <div className="head"><h1>Machines</h1><Link className="button" href="/app/machines/new">Add a machine</Link></div>
      {look.opened > 0 && <p className="tally">Of {many(look.opened, "spindle")} opened after you said &quot;Look inside soon&quot;, <b>{look.bearing} had bearing damage</b>. <Link href="/app/found">What was found</Link></p>}
      <div className="sieve"><nav aria-label="Which machines" className="boxes">{([["all", "All"], ["decide", "Waiting for your call"], ["due", "Visit due"]] as const).map(([k, w]) => <Link key={k} href={k === "all" ? "/app" : `/app?show=${k}`} aria-current={k === kind ? "page" : undefined}>{w} <b>{kinds[k].length}</b></Link>)}</nav>
        <form role="search"><label htmlFor="q" className="sr">Find a machine, customer or serial number</label><input id="q" name="q" type="search" defaultValue={find} placeholder="Machine, customer or serial" /><button type="submit" className="second">Find</button></form></div>
      {!rows.length && <p>{find ? `Nothing matches "${find}".` : kind === "decide" ? "Every visit has a call." : "No visit is due."} <Link href="/app">Show all machines</Link></p>}
      {[...by].map(([customer, cards]) => (
        <section key={customer} aria-label={customer} className="shop"><h2>{customer}</h2>
          <ul className="racks">{cards.map((c) => (
            <li key={c.m.id}><div className="what"><Link href={`/app/machines/${c.m.id}`}>{c.m.name}</Link><small>{[c.m.make, c.spindle.model].filter(Boolean).join(", ")}</small></div>
              <div className="state">{c.open ? <><Link className="button small" href={`/app/visits/${c.open.id}`}>Finish the visit of {shortDay(c.open.day)}</Link>{c.last && <small>Before: <Tag grade={c.grade} /></small>}</> : <><Tag grade={c.grade} />{c.last?.answer === "call" && <b className="asks-call">Customer asks for a call</b>}</>}</div>
              <div className="when">{c.last ? <>Last visit {shortDay(c.last.day)}</> : c.opened ? <>Opened {shortDay(c.opened.day)}</> : "No visit yet"}<small className={c.late >= 0 && !c.open ? "late" : undefined}>{c.open ? "" : !c.last ? "First recordings are due" : c.late > 0 ? `Next was due ${many(c.late, "day")} ago` : c.late === 0 ? "Next is due today" : `Next by ${shortDay(c.due)}`}</small></div></li>))}</ul></section>))}
      <p className="note-small">{MEANS.fine.replace("Close to", "\"Fine\" means close to")}</p>
    </>
  );
}
function Start({ spindle, routine, sensor }: { spindle: boolean; routine: boolean; sensor: boolean }) {
  const step = (done: boolean, href: string, name: string, words: string) => <li className={done ? "done" : undefined}><h2><Link href={href}>{name}</Link>{done && <small> Done</small>}</h2><p>{words}</p></li>;
  return <><h1>Start your book</h1><p className="lead">Three things to fill in once. After that, a visit takes a few minutes at the machine.</p>
    <ol className="begin">{step(sensor, "/app/routines#sensors", "Add your sensor", "What its files hold, and how it is held on.")}{step(routine, "/app/routines#routines", "Write down one routine", "The speeds and sensor spots you will repeat on every visit.")}{step(spindle, "/app/spindles/new", "Add a spindle model", "With the sizes of its bearings, if you have them.")}{step(false, "/app/machines/new", "Add the first machine", "Then record it while it runs well. Three good visits make a past.")}</ol></>;
}
