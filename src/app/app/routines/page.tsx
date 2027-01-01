import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { RoutineForm, SensorForm } from "@/client/desk";
import { KINDS, type MachineRow, type RoutineRow, type SensorRow, type Step, type VisitRow } from "@/product/types";
import { sensorLabel, stepLong } from "@/product/words";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Routines and sensors" };
export default async function Page() {
  const ws = await pageWorkspace(), sensors = ws.data.list<SensorRow>("sensor"), routines = ws.data.list<RoutineRow>("routine"), machines = ws.data.list<MachineRow>("machine", { limit: 5000 }), visits = new Set(ws.data.list<VisitRow>("visit", { limit: 100000 }).map((v) => v.sensor_id));
  const buttons = (kind: "sensors" | "routines", r: { id: string; name: string; retired: number }, used: boolean) => <><Do path={`/api/${kind}/${r.id}`} method="PATCH" body={{ retired: !r.retired }}>{r.retired ? "Put back" : "Put out of use"}</Do>{!used && <Do path={`/api/${kind}/${r.id}`} method="DELETE" confirm={`Delete ${r.name}?`}>Delete</Do>}</>;
  return (
    <>
      <h1>Routines and sensors</h1>
      <p className="lead">The same speeds, the same spots, the same sensor. Only then can two visits be compared.</p>
      <section aria-labelledby="routines"><h2 id="routines">Routines</h2><p>A routine can&apos;t be changed after you add it. Another speed or spot is another routine.</p>
        <ul className="kit">{routines.map((r) => <li key={r.id} className={r.retired ? "off" : undefined}><h3>{r.name}{!!r.retired && ", out of use"}</h3><ol>{(JSON.parse(r.steps) as Step[]).map((s) => <li key={stepLong(s)}>{stepLong(s)}</li>)}</ol><p className="go">{buttons("routines", r, machines.some((m) => m.routine_id === r.id))}</p></li>)}</ul>
        <details open={!routines.length}><summary>Add a routine</summary><RoutineForm /></details></section>
      <section aria-labelledby="sensors"><h2 id="sensors">Sensors</h2><p>Recordings from two sensors are never compared, even when both are the same model.</p>
        <ul className="kit">{sensors.map((s) => <li key={s.id} className={s.retired ? "off" : undefined}><h3>{sensorLabel(s)}{!!s.retired && ", out of use"}</h3><p>{KINDS[s.kind]}{s.kind === "volts" ? `, ${s.factor} mV for each g` : s.kind === "wav" ? `, full scale is ${s.factor} g` : ""}{s.axis && `. Last used column: ${s.axis}`}</p><p className="go">{buttons("sensors", s, visits.has(s.id))}</p></li>)}</ul>
        <details open={!sensors.length}><summary>Add a sensor</summary><SensorForm /></details></section>
    </>
  );
}
