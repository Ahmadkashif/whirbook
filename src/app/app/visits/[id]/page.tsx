import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do, ShareLink } from "@/client/account-forms";
import { DecideForm, Recorder } from "@/client/desk";
import { Levels, Overlay, Tag } from "@/client/view";
import { offerGood, openings, recordings, sentOf, stepsOf, visits } from "@/product/desk";
import { askOwner, canDelete } from "@/product/finished";
import { callMeans, callName, differ, linesOf } from "@/product/papers";
import { TRY } from "@/product/story";
import { type Decided, GRADES, type MachineRow, MEANS, type SensorRow, type VisitRow } from "@/product/types";
import { amongWords, evidence, longDay, many, restsOn, sensorLabel, stepLong, stepName } from "@/product/words";
import { zoneOf } from "@/server/zone";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
export const metadata: Metadata = { title: "Visit" };
export default async function Page({ params }: PageProps<"/app/visits/[id]">) {
  const ws = await pageWorkspace(), v = ws.data.find<VisitRow>("visit", (await params).id);
  if (!v) notFound();
  const m = ws.data.get<MachineRow>("machine", v.machine_id), all = recordings(ws, m), sent = sentOf(ws, v, m, all), done = !!v.decided_at, taken = all.filter((r) => r.visit === v.id), sensor = ws.data.get<SensorRow>("sensor", v.sensor_id), steps = done ? sent.steps.map((s) => s.step) : stepsOf(ws, m), chartOf = (id: string) => all.find((r) => r.id === id)?.chart ?? null;
  const ours: Decided | null = sent.grade === "no-past" || sent.grade === "cannot" ? null : sent.grade, strong = sent.steps.some((s) => s.call?.seen.some((x) => x.clear && x.strength >= 12)), latest = visits(ws, m.id).at(-1)!.id === v.id && !openings(ws, m.id).some((o) => o.visit_id === v.id);
  return (
    <>
      <p className="crumb"><Link href={`/app/machines/${m.id}`}>{m.name}, {m.customer}</Link></p>
      <h1>Visit of {longDay(v.day)}</h1><p>Recorded by {v.by_name} with {sensorLabel(sensor)}.{v.note && ` ${v.note}`}</p>

      {done && <section aria-labelledby="yours" className={`verdict ${v.grade ?? "none"}`}><h2 id="yours">{callName(v, sent)}</h2><p>{callMeans(v, sent)}</p><p>Decided by {v.decided_by} on {longDay(v.decided_on!)}.{differ(v, sent) && ` The program said "${GRADES[sent.grade]}".`}{v.reason && ` Why: ${v.reason}`}{!!v.good && " These recordings are part of its good past."}</p>
        {v.answer && <p><b>{v.answer === "call" ? "The customer asks for a call." : "The customer has read the report."}</b></p>}
        <p className="go"><a className="button" href={`/api/visits/${v.id}/report`} download>Download the report</a>{latest && <Do path={`/api/visits/${v.id}/decision`} method="DELETE" confirm="Take your call back? The visit opens again, and links to its report stop working until you decide. Its recordings stay.">Take the call back</Do>}</p>
        <details className="act"><summary>Send the customer a link</summary><p>They see this one visit: your call, your reason, your note and the evidence. No account needed.</p><ShareLink kind="visit" id={v.id} link={getShare(ws, "visit", v.id)} zone={zoneOf(ws).zone} /></details></section>}

      {!done && <section aria-labelledby="rec"><h2 id="rec">Recordings</h2>
        {!canDelete(ws, v.finished_at) && <p>This visit was decided once, so it and the recordings it had then are kept as proof. {askOwner(ws, "delete them")}</p>}
        {!!ws.sample && <details className="act"><summary>Made-up recordings to try</summary><p>Save one, then add it below. They fit {m.name}&apos;s routine, from Stick sensor A or B.</p><ul className="tries">{Object.entries(TRY).map(([name, t]) => <li key={name}><a href={`/api/sample-file?name=${name}`} download>{t.words}</a></li>)}</ul></details>}
        <ol className="takes">{steps.map((s, i) => { const mine = taken.filter((r) => r.step === i); return <li key={stepName(s) + s.spot}><div><h3>{stepName(s)}</h3><p>{stepLong(s)}</p></div><div>
          {mine.length > 0 && <ul className="files">{mine.map((r) => <li key={r.id}><span>{r.file ? <a href={`/api/files/${r.file}`} download>{r.name}</a> : r.name}<small>{r.seconds.toFixed(1)} seconds at {Math.round(r.rate).toLocaleString("en-US")} a second{r.made.axis && `, ${r.made.axis}`}. {r.m.velocity.toFixed(2)} mm/s and {r.m.acceleration.toFixed(1)} m/s&sup2; overall.</small>{r.warnings.map((w) => <small key={w} className="warn">{w}</small>)}</span>{canDelete(ws, r.proof) ? <Do path={`/api/recordings/${r.id}`} method="DELETE" confirm={r.proof ? `Delete ${r.name} for good? A call was made on it, and this is its only copy here.` : `Delete ${r.name}?`}>Delete</Do> : <small>Kept as proof</small>}</li>)}</ul>}
          <Recorder visit={v.id} step={i} label={stepName(s)} taken={mine.length} /></div></li>; })}</ol></section>}

      {taken.length > 0 && <section aria-labelledby="call"><h2 id="call">{done ? "What the program found" : "The program's call"}</h2>
        {!done && <div className="ours"><Tag grade={sent.grade} big /><p>{MEANS[sent.grade]}</p></div>}
        {sent.steps.map((s) => { const l = linesOf(s, chartOf), among = amongWords(s), mine = taken.filter((r) => s.recordings.includes(r.id)); return (
          <article key={stepName(s.step) + s.step.spot} className="proof"><div><h3>{stepName(s.step)}</h3><p><Tag grade={s.grade} words={s.call ? undefined : "Not recorded"} /></p><ul>{evidence(s).map((e) => <li key={e}>{e}</li>)}</ul>{s.call && <p className="rests">{restsOn(s)}</p>}{among && <p className="rests">{among}</p>}
            {done && mine.length > 0 && <ul className="files">{mine.map((r) => <li key={r.id}><span>{r.file ? <a href={`/api/files/${r.file}`} download>{r.name}</a> : <>{r.name}<small>Measured, but the file isn&apos;t kept in this sample.</small></>}{r.warnings.map((w) => <small key={w} className="warn">{w}</small>)}</span></li>)}</ul>}</div>
            {l && <div><Overlay l={l} tone={s.grade} /><Levels s={s} /></div>}</article>); })}
        <p className="note-small">The call looks for change and for knocks in step with the bearing. It can miss damage, above all at slow speed or light load, and the part it names is a guide only.</p></section>}

      {!done && taken.length > 0 && <section aria-labelledby="mine"><h2 id="mine">You decide</h2><DecideForm key={sent.grade} visit={v.id} ours={ours} good={offerGood(ws, v, sent)} strong={strong} /></section>}
      {!done && canDelete(ws, v.finished_at) && <section className="end"><Do path={`/api/visits/${v.id}`} method="DELETE" confirm={v.finished_at ? `Delete this visit for good, with ${v.note ? "its note and " : ""}${many(taken.length, "recording")}? A call was made on it, and the customer may have that report.` : "Delete this visit and its recordings?"} then={`/app/machines/${m.id}`}>Delete this visit</Do></section>}
    </>
  );
}
