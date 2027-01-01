"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { type Bearing, impossible, orders, type Part, parts } from "@/engine/bearing";
import type { Decided, Fitted, SensorRow, SpindleRow } from "@/product/types";
import { DIRECTIONS, FINDINGS, GRADES, KINDS, PARTS, PLACES } from "@/product/types";
import { Field, Form } from "./form";
import { send } from "./send";
import { Start } from "./start";
export { Start };

const go = (to: string) => window.location.assign(to);
export function Pick({ label, name, options, value, hint, onChange }: { label: string; name: string; options: [string, string][]; value?: string; hint?: string; onChange?: (v: string) => void }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><select id={id} name={name} defaultValue={value} aria-describedby={hint ? `${id}-h` : undefined} onChange={onChange && ((e) => onChange(e.target.value))}>{options.map(([v, words]) => <option key={v} value={v}>{words}</option>)}</select>{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
export function Words({ label, name, value, hint, rows = 3, max = 2000 }: { label: string; name: string; value?: string; hint?: string; rows?: number; max?: number }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><textarea id={id} name={name} rows={rows} maxLength={max} defaultValue={value} aria-describedby={hint ? `${id}-h` : undefined} />{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
const pairs = (o: Record<string, string>, first?: string): [string, string][] => [...(first ? [["", first] as [string, string]] : []), ...Object.entries(o)];

/* Bearings */
type Typed = { name: string; rollers: string; rollerMm: string; pitchMm: string; angleDeg: string };
const blank: Typed = { name: "", rollers: "", rollerMm: "", pitchMm: "", angleDeg: "15" };
const asBearing = (t: Typed): Bearing | null => (t.rollers && t.rollerMm && t.pitchMm && t.angleDeg !== "" ? { rollers: +t.rollers, rollerMm: +t.rollerMm, pitchMm: +t.pitchMm, angleDeg: +t.angleDeg } : null);
/** The four sizes with what follows from them, so that a slip of the finger shows. */
export function Sizes({ legend, value, set, rpm, named = true }: { legend: string; value: Typed; set: (t: Typed) => void; rpm: number; named?: boolean }) {
  const b = asBearing(value), wrong = b && impossible(b), o = b && !wrong ? orders(b) : null, id = useId();
  const box = (key: keyof Typed, label: string, more = {}) => <p data-part="field"><label htmlFor={`${id}-${key}`}>{label}</label><input id={`${id}-${key}`} value={value[key]} inputMode="decimal" onChange={(e) => set({ ...value, [key]: e.target.value.replace(",", ".") })} {...more} /></p>;
  return (
    <fieldset className="sizes"><legend>{legend}</legend>
      {named && <p data-part="field"><label htmlFor={`${id}-name`}>Bearing name, if you know it</label><input id={`${id}-name`} value={value.name} maxLength={60} onChange={(e) => set({ ...value, name: e.target.value })} /></p>}
      <div className="four">{box("rollers", "Balls or rollers", { inputMode: "numeric" })}{box("rollerMm", "Their diameter, mm")}{box("pitchMm", "Pitch diameter, mm")}{box("angleDeg", "Contact angle, degrees")}</div>
      <div role="status" className="worked">{wrong ? <p className="bad">{wrong}</p> : o ? <><p>At {rpm.toLocaleString("en-US")} rpm a damaged spot would knock this often:</p><dl>{parts.map((p: Part) => <div key={p}><dt>{PARTS[p]}</dt><dd>{((o[p] * rpm) / 60).toFixed(1)} a second<small>{o[p].toFixed(2)} a turn</small></dd></div>)}</dl></> : <p>Fill in all four sizes. The pitch diameter is halfway between the bore and the outside diameter.</p>}</div>
    </fieldset>
  );
}
export function BearingTool() {
  const [t, set] = useState<Typed>({ name: "", rollers: "19", rollerMm: "12.7", pitchMm: "90", angleDeg: "15" }), [rpm, setRpm] = useState("3000"), id = useId();
  return <div className="tool"><p data-part="field"><label htmlFor={id}>Speed, rpm</label><input id={id} value={rpm} inputMode="numeric" onChange={(e) => setRpm(e.target.value.replace(/\D/g, ""))} /></p><Sizes legend="Your bearing" value={t} set={set} rpm={Math.min(200_000, Math.max(0, Number(rpm) || 0))} named={false} /></div>;
}
export function SpindleForm({ s, can = true }: { s?: SpindleRow; can?: boolean }) {
  const had = s ? (JSON.parse(s.bearings) as Fitted[]) : [], from = (p: string): Typed => { const b = had.find((x) => x.place === p); return b ? { name: b.name, rollers: String(b.rollers), rollerMm: String(b.rollerMm), pitchMm: String(b.pitchMm), angleDeg: String(b.angleDeg) } : blank; };
  const [front, setFront] = useState(from("front")), [rear, setRear] = useState(from("rear")), empty = (t: Typed) => !t.rollers && !t.rollerMm && !t.pitchMm;
  return (
    <Form button={s ? "Save this spindle" : "Add this spindle"} className={can ? undefined : "locked"} done={() => go("/app/spindles")} action={async (v) => {
      const bearings = ([["front", front], ["rear", rear]] as const).filter(([, t]) => !empty(t)).map(([place, t]) => { const b = asBearing(t); if (!b) throw new Error(`Fill in all four sizes of the ${PLACES[place]}, or leave them all empty.`); return { place, name: t.name, ...b }; });
      await send(s ? `/api/spindles/${s.id}` : "/api/spindles", { maker: v.maker, model: v.model, max_rpm: v.max_rpm || null, source: v.source ?? "", bearings }, s ? "PUT" : "POST");
    }}>
      <div className="three"><Field label="Spindle maker" name="maker" defaultValue={s?.maker} maxLength={80} /><Field label="Model" name="model" defaultValue={s?.model} maxLength={80} /><Field label="Top speed, rpm" name="max_rpm" type="number" min={100} max={200000} required={false} defaultValue={s?.max_rpm ?? ""} /></div>
      <p>Take the bearing sizes from the maker&apos;s sheet. Without them you still get levels, but no bearing pattern can be seen, and &quot;Look inside soon&quot; can&apos;t come up.</p>
      <Sizes legend="Front bearing, at the tool" value={front} set={setFront} rpm={3000} /><Sizes legend="Rear bearing" value={rear} set={setRear} rpm={3000} />
      <Field label="Where the sizes come from" name="source" required={false} defaultValue={s?.source} maxLength={200} hint="A sheet, a drawing or a teardown. The next person will want to know." />
    </Form>
  );
}

/* Sensors and routines */
export function SensorForm() {
  const [kind, setKind] = useState("g");
  return (
    <Form button="Add this sensor" done={() => window.location.reload()} action={async (v) => { await send("/api/sensors", { name: v.name, kind, factor: v.factor || 1, mount: v.mount }); }}>
      <Field label="Name of the sensor" name="name" maxLength={80} hint="Its make and number, so two sensors aren't mixed up." />
      <Pick label="What its files hold" name="kind" options={pairs(KINDS)} value="g" onChange={setKind} />
      {kind === "volts" && <Field label="Millivolts for each g" name="factor" type="number" step="any" min="0.001" hint="From its calibration sheet, often 10 or 100." />}
      {kind === "wav" && <Field label="How many g is full scale" name="factor" type="number" step="any" min="0.001" hint="A WAV file doesn't say this. It's in the sensor's settings or manual." />}
      <Field label="How it is held on" name="mount" required={false} maxLength={60} hint="Screwed on, on a magnet, or by hand. This changes the high tones, so keep it the same." />
    </Form>
  );
}
type StepForm = { place: string; spot: string; direction: string; rpm: string; seconds: string };
export function RoutineForm() {
  const first: StepForm = { place: "front", spot: "", direction: "upright", rpm: "3000", seconds: "10" }, [steps, setSteps] = useState<StepForm[]>([first, { ...first, place: "rear" }]), id = useId();
  const change = (i: number, key: keyof StepForm, v: string) => setSteps(steps.map((s, j) => (j === i ? { ...s, [key]: v } : s)));
  return (
    <Form button="Add this routine" done={() => window.location.reload()} action={async (v) => { await send("/api/routines", { name: v.name, steps }); }}>
      <Field label="Name of the routine" name="name" maxLength={80} hint="Such as: warm spindle, no tool, 3,000 rpm." />
      <ol className="steps">{steps.map((s, i) => { const at = `${id}-${i}`; return (
        <li key={i}><fieldset><legend>Step {i + 1}</legend><div className="three">
          <p data-part="field"><label htmlFor={`${at}-p`}>Sensor at the</label><select id={`${at}-p`} value={s.place} onChange={(e) => change(i, "place", e.target.value)}>{pairs(PLACES).map(([v, w]) => <option key={v} value={v}>{w}</option>)}</select></p>
          <p data-part="field"><label htmlFor={`${at}-s`}>Exact spot</label><input id={`${at}-s`} value={s.spot} maxLength={80} onChange={(e) => change(i, "spot", e.target.value)} /></p>
          <p data-part="field"><label htmlFor={`${at}-d`}>Pointing</label><select id={`${at}-d`} value={s.direction} onChange={(e) => change(i, "direction", e.target.value)}>{pairs(DIRECTIONS).map(([v, w]) => <option key={v} value={v}>{w}</option>)}</select></p>
          <p data-part="field"><label htmlFor={`${at}-r`}>Speed, rpm</label><input id={`${at}-r`} value={s.rpm} inputMode="numeric" onChange={(e) => change(i, "rpm", e.target.value.replace(/\D/g, ""))} /></p>
          <p data-part="field"><label htmlFor={`${at}-t`}>Seconds</label><input id={`${at}-t`} value={s.seconds} inputMode="numeric" onChange={(e) => change(i, "seconds", e.target.value.replace(/\D/g, ""))} /></p>
        </div>{steps.length > 1 && <button type="button" className="plain" onClick={() => setSteps(steps.filter((_, j) => j !== i))}>Take out step {i + 1}</button>}</fieldset></li>); })}</ol>
      {steps.length < 6 && <p><button type="button" className="second" onClick={() => setSteps([...steps, { ...steps.at(-1)! }])}>Add a step</button></p>}
    </Form>
  );
}

/* Machines */
type MachineValues = { id: string; customer: string; name: string; make: string; serial: string; spindle_id: string; routine_id: string; every: number; note: string };
export function MachineForm({ m, spindles, routines, customers, today }: { m?: MachineValues; spindles: [string, string][]; routines: [string, string][]; customers: string[]; today: string }) {
  const [reason, setReason] = useState("running");
  return (
    <Form button={m ? "Save" : "Add this machine"} action={async (v) => {
      if (m) { await send(`/api/machines/${m.id}`, v, "PATCH"); window.location.reload(); return; }
      const { machine } = await send<{ machine: { id: string } }>("/api/machines", v); go(`/app/machines/${machine.id}`);
    }}>
      <div className="two"><Field label="Customer" name="customer" list="customers" defaultValue={m?.customer} maxLength={100} /><Field label="Machine, as they call it" name="name" defaultValue={m?.name} maxLength={100} /></div><datalist id="customers">{customers.map((c) => <option key={c} value={c} />)}</datalist>
      <div className="two"><Field label="Make and model" name="make" required={false} defaultValue={m?.make} maxLength={100} /><Field label="Serial number" name="serial" required={false} defaultValue={m?.serial} maxLength={60} /></div>
      <div className="two"><Pick label="Spindle" name="spindle_id" options={spindles} value={m?.spindle_id} /><Pick label="Routine" name="routine_id" options={routines} value={m?.routine_id} hint={m ? "Another speed or sensor spot can't be compared with the recordings so far." : undefined} /></div>
      {!m && <div className="two"><Pick label="This spindle was" name="reason" options={[["running", "already running when we started"], ["new", "fitted new"], ["rebuilt", "rebuilt"]]} value="running" onChange={setReason} /><Field label={reason === "running" ? "Your book starts on" : "Fitted on"} name="started" type="date" defaultValue={today} max={today} /></div>}
      <div className="two"><Field label="Days between visits" name="every" type="number" min={1} max={730} defaultValue={m?.every ?? 90} /></div>
      <Words label="Note" name="note" value={m?.note} max={1000} />
    </Form>
  );
}
export function VisitForm({ machine, sensors, today, last }: { machine: string; sensors: [string, string][]; today: string; last?: string }) {
  return (
    <Form button="Start the visit" action={async (v) => { const { visit } = await send<{ visit: { id: string } }>(`/api/machines/${machine}/visits`, v); go(`/app/visits/${visit.id}`); }}>
      <div className="two"><Field label="Day" name="day" type="date" defaultValue={today} max={today} /><Pick label="Sensor" name="sensor_id" options={sensors} value={last} hint={last ? "This was used last time. Another one can't be compared." : undefined} /></div>
      <Words label="Note" name="note" hint="Warm-up, tool in or out, what the operator said." rows={2} />
    </Form>
  );
}
export function OpeningForm({ machine, today }: { machine: string; today: string }) {
  const [finding, setFinding] = useState("bearing"), id = useId();
  return (
    <Form button="Save what was found" action={async (_, f) => { await send(`/api/machines/${machine}/openings`, new FormData(f)); window.location.reload(); }}>
      <div className="two"><Field label="Opened or changed on" name="day" type="date" defaultValue={today} max={today} /><Pick label="Found inside" name="finding" options={pairs(FINDINGS)} value="bearing" onChange={setFinding} /></div>
      <div className="two">{finding === "bearing" ? <Pick label="Which part" name="part" options={[["", "Not sure"], ...pairs(PARTS), ["several", "several parts"]]} /> : <input type="hidden" name="part" value="" />}<Pick label="What runs now" name="after" options={[["rebuilt", "This spindle, rebuilt"], ["new", "Another spindle"], ["opened", "This spindle, closed again as it was"]]} value="rebuilt" /></div>
      <Words label="What you saw" name="note" />
      <p data-part="field"><label htmlFor={id}>Photo, if you took one</label><input id={id} name="photo" type="file" accept="image/png,image/jpeg,image/webp" /></p>
      <p>The recordings so far stay in the book. New ones start a new past, because a rebuilt spindle has its own sound.</p>
    </Form>
  );
}

/* A visit */
type Ask = { file: File; columns: string[] | null; rate: boolean };
export function Recorder({ visit, step, label, taken }: { visit: string; step: number; label: string; taken: number }) {
  const router = useRouter(), id = useId(), [busy, setBusy] = useState(""), [said, setSaid] = useState<string[]>([]), [ask, setAsk] = useState<Ask | null>(null), [rest, setRest] = useState<File[]>([]);
  async function run(files: File[], more: { column?: string; rate?: string } = {}) {
    const bad: string[] = []; setSaid([]); setAsk(null);
    for (const [i, file] of files.entries()) {
      setBusy(`Reading ${file.name}`);
      const f = new FormData(); f.set("file", file); f.set("step", String(step)); if (more.column) f.set("column", more.column); if (more.rate) f.set("rate", more.rate);
      try { const out = await send<{ choose?: { columns: string[] | null; rate: boolean } }>(`/api/visits/${visit}/recordings`, f); if (out.choose) { setAsk({ file, ...out.choose }); setRest(files.slice(i + 1)); break; } } catch (e) { bad.push(`${file.name}: ${(e as Error).message}`); }
    }
    setBusy(""); setSaid(bad); router.refresh();
  }
  if (taken >= 3 && !ask) return null;
  return (
    <div className="recorder">
      {!ask && <p data-part="field"><label htmlFor={id}>{taken ? "Add another recording" : "Add recordings"}<span className="sr"> of {label}</span></label><input id={id} type="file" multiple accept=".csv,.txt,.wav,text/csv,text/plain,audio/wav" disabled={!!busy} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void run(files); }} /><small>{taken === 1 ? "One more, taken without moving the sensor. A rise has to be in both." : "CSV or WAV, up to 60 MB. Two are better than one."}</small></p>}
      {ask && <form className="asked" onSubmit={(e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget)) as { column?: string; rate?: string }; void run([ask.file, ...rest], v); }}>
        <p><b>{ask.file.name}</b> needs {ask.columns && ask.rate ? "two answers" : "one answer"}.</p>
        {ask.columns && <Pick label="Which column is this sensor?" name="column" options={ask.columns.map((c) => [c, c])} />}
        {ask.rate && <Field label="Samples a second" name="rate" type="number" min={1} step="any" hint="The file doesn't say. It's in the settings of the recorder, often 25,600." />}
        <p className="go"><button type="submit">Use this</button><button type="button" className="plain" onClick={() => setAsk(null)}>Leave this file out</button></p></form>}
      <p role="status">{busy}</p>{said.map((s) => <p key={s} role="alert">{s}</p>)}
    </div>
  );
}
export function DecideForm({ visit, ours, good, strong }: { visit: string; ours: Decided | null; good: boolean; strong: boolean }) {
  const [grade, setGrade] = useState<string>(ours ?? "none"), differs = grade !== (ours ?? "none"), id = useId();
  return (
    <Form button="Save my call" action={async (v, f) => { await send(`/api/visits/${visit}/decision`, { grade: grade === "none" ? null : grade, reason: v.reason ?? "", good: new FormData(f).get("good") === "on" }); window.location.reload(); }}>
      <fieldset className="calls"><legend>Your call</legend>{(["fine", "watch", "look", "none"] as const).map((g) => <label key={g} className={`call ${g}`}><input type="radio" name="grade" value={g} checked={grade === g} onChange={() => setGrade(g)} /><span>{g === "none" ? "No grade this time" : GRADES[g]}{(ours ?? "none") === g && <small>the program&apos;s call</small>}</span></label>)}</fieldset>
      <p data-part="field"><label htmlFor={id}>{differs ? "Why you see it another way" : "Reason, for the report"}</label><textarea id={id} name="reason" rows={2} maxLength={1000} required={differs} /></p>
      {grade !== "look" && <label className="tick"><input type="checkbox" name="good" defaultChecked={good} /> Use these recordings as part of this spindle&apos;s good past</label>}
      {grade !== "look" && strong && <p className="note">A strong bearing pattern stands in these recordings. If you name them good, a bearing that is already damaged becomes the normal that later visits are held against.</p>}
    </Form>
  );
}
export function GoodBox({ visit, good, label }: { visit: string; good: boolean; label: string }) {
  const [on, setOn] = useState(good), [say, setSay] = useState(""), router = useRouter();
  return <><label className="tick"><input type="checkbox" checked={on} onChange={async (e) => { const next = e.target.checked; setOn(next); setSay(""); try { await send(`/api/visits/${visit}`, { good: next }, "PATCH"); router.refresh(); } catch (x) { setOn(!next); setSay((x as Error).message); } }} /><span>Good<span className="sr">: {label}</span></span></label><span role="alert">{say}</span></>;
}
export function Answer({ token, answer }: { token: string; answer: "seen" | "call" | null }) {
  const [now, setNow] = useState(answer), [say, setSay] = useState(""), act = async (a: "seen" | "call") => { setSay(""); try { await send(`/api/shared/${token}`, { answer: a }); setNow(a); } catch (e) { setSay((e as Error).message); } };
  return <div className="answer"><p role="status">{now === "call" ? "You asked for a call about this report." : now === "seen" ? "You marked this report as read." : ""}</p><p className="go">{now !== "call" && <button type="button" onClick={() => act("call")}>Ask for a call</button>}{!now && <button type="button" className="second" onClick={() => act("seen")}>Mark as read</button>}</p><p role="alert">{say}</p></div>;
}
