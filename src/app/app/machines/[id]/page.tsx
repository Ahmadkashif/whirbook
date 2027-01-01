import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { GoodBox, MachineForm, OpeningForm, VisitForm } from "@/client/desk";
import { Tag } from "@/client/view";
import { type Fall, Waterfall } from "@/client/waterfall";
import { orders } from "@/engine/bearing";
import { bearingAt, lives, openings, recordings, sentOf, stepsOf, visits } from "@/product/desk";
import { askOwner } from "@/product/finished";
import { FINDINGS, GRADES, type MachineRow, PARTS, REASONS, type RoutineRow, type SensorRow, type SpindleRow } from "@/product/types";
import { bandWords, evidence, longDay, many, sensorLabel, shortDay, stepName } from "@/product/words";
import { today } from "@/server/zone";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Machine" };
const SHOWN = 12;
export default async function Page({ params, searchParams }: PageProps<"/app/machines/[id]">) {
  const ws = await pageWorkspace(), m = ws.data.find<MachineRow>("machine", (await params).id), q = await searchParams;
  if (!m) notFound();
  const times = lives(ws, m.id), life = times.find((l) => l.id === q.time) ?? times.at(-1)!, now = life === times.at(-1), all = recordings(ws, m), every = visits(ws, m.id), mine = every.filter((v) => v.life_id === life.id), found = openings(ws, m.id);
  const spindle = ws.data.get<SpindleRow>("spindle", life.spindle_id), steps = stepsOf(ws, m), at = typeof q.step === "string" && steps[+q.step] ? +q.step : 0, step = steps[at]!, open = every.find((v) => !v.decided_at), sensors = ws.data.list<SensorRow>("sensor", { where: { retired: 0 } });
  const sents = new Map(mine.map((v) => [v.id, sentOf(ws, v, m, all)])), last = mine.filter((v) => v.decided_at).at(-1), grade = last ? (last.grade ?? sents.get(last.id)!.grade) : null;
  const drawn = mine.map((v) => ({ v, r: all.find((r) => r.visit === v.id && r.step === at) })).filter((x) => x.r).slice(-SHOWN), newest = drawn.at(-1), call = newest && sents.get(newest.v.id)!.steps[at]?.call;
  const lead = call?.seen.filter((s) => s.clear).sort((a, b) => b.strength - a.strength)[0], band = lead?.pattern.band[0] ?? 5000, bearing = bearingAt(spindle, step.place), o = bearing && orders(bearing), href = (step: number, time = life.id) => `/app/machines/${m.id}?step=${step}&time=${time}#past`;
  const pick = (r: (typeof all)[number]) => r.chart.bands.find((b) => b.band[0] === band) ?? r.chart.bands.at(-1)!;
  const rows = drawn.map(({ v, r }): Fall => { const s = sents.get(v.id)!, part = s.steps[at]; return { id: v.id, label: shortDay(v.day), db: pick(r!).db, tone: part?.grade ?? "cannot", words: v.decided_at ? (v.grade ? GRADES[v.grade] : "No grade") : `${GRADES[s.grade]}, not decided`, lines: part ? evidence(part).slice(0, 2) : [], href: `/app/visits/${v.id}` }; });
  return (
    <>
      <p className="crumb"><Link href="/app">Machines</Link></p>
      <div className="head"><div><h1>{m.name}</h1><p>{[m.customer, m.make, m.serial && `serial ${m.serial}`, `${spindle.maker} ${spindle.model}`].filter(Boolean).join(", ")}</p></div><Tag grade={grade} big /></div>
      {m.note && <p>{m.note}</p>}
      {last?.answer === "call" && <p className="note">The customer asked for a call about the report of {longDay(last.day)}.</p>}
      {open ? <p className="go"><Link className="button" href={`/app/visits/${open.id}`}>Finish the visit of {shortDay(open.day)}</Link></p> : m.retired ? <p className="go">This machine is out of use. <Do path={`/api/machines/${m.id}`} method="PATCH" body={{ retired: false }}>Put it back</Do></p>
        : <details className="act"><summary>New visit</summary>{sensors.length ? <VisitForm machine={m.id} today={today(ws)} sensors={sensors.map((s) => [s.id, sensorLabel(s)])} last={every.at(-1)?.sensor_id} /> : <p><Link href="/app/routines#sensors">Add a sensor</Link> first.</p>}</details>}

      <section aria-labelledby="past"><h2 id="past">{now ? "Its past" : "An earlier time"}</h2><p>{REASONS[life.reason]}, {longDay(life.started)}. {many(mine.filter((v) => v.good).length, "good visit")} in the past that new recordings are held against.</p>
        {times.length > 1 && <nav className="boxes" aria-label="Times of this spindle">{times.map((l) => <Link key={l.id} href={href(at, l.id)} aria-current={l === life ? "page" : undefined}>{l === times.at(-1) ? "Now, from" : "From"} {shortDay(l.started)}</Link>)}</nav>}
        {steps.length > 1 && <nav className="boxes" aria-label="Steps of the routine">{steps.map((s, i) => <Link key={stepName(s) + s.spot} href={href(i)} aria-current={i === at ? "page" : undefined}>{stepName(s)}</Link>)}</nav>}
        {rows.length ? <Waterfall key={`${life.id}${at}`} rows={rows} turns={Math.round(newest!.r!.chart.step * rows[0]!.db.length)} marks={o ? (lead ? [{ at: o[lead.part], name: PARTS[lead.part] }, { at: o[lead.part] * 2, name: "twice that" }] : [{ at: o.outer, name: PARTS.outer }, { at: o.inner, name: PARTS.inner }]) : []}
          note={`Each line is one visit, the newest in front. A line that grows at the dashed place is a knock that comes back in step with the bearing. Sound from ${bandWords(pick(newest!.r!).band)}. ${lead ? "" : o ? "The dashed places are where damaged rings would show. " : "Fill in the bearing's sizes to see where damage would show. "}${mine.length > SHOWN ? `The latest ${SHOWN} visits are drawn.` : ""}`} />
          : <p>No recordings at this step yet.</p>}</section>

      {mine.length > 0 && <section aria-labelledby="visits"><h2 id="visits">Visits</h2><div className="wide" tabIndex={0} role="region" aria-label="Visits"><table className="past"><thead><tr><th scope="col">Day</th><th scope="col">Your call</th><th scope="col">The program&apos;s call</th><th scope="col">By</th><th scope="col">Good past</th></tr></thead>
        <tbody>{mine.toReversed().map((v) => <tr key={v.id}><th scope="row"><Link href={`/app/visits/${v.id}`}>{shortDay(v.day)}</Link></th><td>{v.decided_at ? <Tag grade={v.grade ?? "no-past"} words={v.grade ? undefined : "No grade"} /> : "Not decided"}</td><td data-name="Program:">{GRADES[sents.get(v.id)!.grade]}</td><td data-name="By:">{v.by_name}</td><td>{v.decided_at && now ? <GoodBox visit={v.id} good={!!v.good} label={shortDay(v.day)} /> : v.good ? "Good" : ""}</td></tr>)}</tbody></table></div><p className="note-small">The past stays as you set it. It never rolls forward by itself, so a slow change can&apos;t hide in it. Calls that were already made don&apos;t change when you tick a visit.</p></section>}

      <section aria-labelledby="inside"><h2 id="inside">Opened or changed</h2>
        {found.length > 0 && <ul className="insides">{found.toReversed().map((f, i) => { const v = every.find((x) => x.id === f.visit_id); return <li key={f.id}><h3>{shortDay(f.day)}: {FINDINGS[f.finding].toLowerCase()}{f.part && `, ${f.part in PARTS ? PARTS[f.part as keyof typeof PARTS] : "several parts"}`}</h3><p>{v?.grade ? <>The call before it, on {shortDay(v.day)}: <Tag grade={v.grade} /></> : "There was no graded call before it."}</p>{f.note && <p>{f.note}</p>}<p className="go">{f.photo_id && <a href={`/api/files/${f.photo_id}`}>Photo</a>}<small>Written by {f.by_name}</small>{i === 0 && !every.some((x) => x.life_id === times.at(-1)!.id) && (ws.role === "owner" ? <Do path={`/api/openings/${f.id}`} method="DELETE" confirm={`Take this finding out for good${f.photo_id ? ", with its note and photo" : f.note ? ", with its note" : ""}? It no longer counts beside the call, and the past before it comes back.`}>Take out</Do> : <small>{askOwner(ws, "take it out")}</small>)}</p></li>; })}</ul>}
        {!open && !m.retired && <details className="act"><summary>Write down what was found</summary><OpeningForm machine={m.id} today={today(ws)} /></details>}{open && <p>{found.length ? "" : "Not opened since your book on it began. "}Finish the open visit first, then you can write down what was found.</p>}</section>

      <section aria-labelledby="about"><h2 id="about">About this machine</h2><details className="act"><summary>Change its details</summary><MachineForm today={today(ws)} m={m} spindles={ws.data.list<SpindleRow>("spindle", { order: "maker" }).map((s) => [s.id, `${s.maker} ${s.model}`])} routines={ws.data.list<RoutineRow>("routine").filter((r) => !r.retired || r.id === m.routine_id).map((r) => [r.id, r.name])} customers={[]} /></details>
        <p className="go">{!m.retired && <Do path={`/api/machines/${m.id}`} method="PATCH" body={{ retired: true }}>Put out of use</Do>}{ws.role === "owner" && <Do path={`/api/machines/${m.id}`} method="DELETE" confirm={`Delete ${m.name} with all its visits, recordings and findings?`} then="/app">Delete</Do>}</p></section>
    </>
  );
}
