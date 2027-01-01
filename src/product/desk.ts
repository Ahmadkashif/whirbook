// The work itself: machines, visits, recordings, calls, decisions and what was found inside.
import { createHash } from "node:crypto";
import { z } from "zod";
import { type Bearing, impossible } from "../engine/bearing.ts";
import { type Grade, judge, limits, place, type Setup, why, worst } from "../engine/call.ts";
import { chart } from "../engine/chart.ts";
import { ENGINE, type Measures, measure } from "../engine/measure.ts";
import { G, readRecording, troubles, Unreadable } from "../engine/read.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { deleteFile, readFile, saveFile } from "../server/files.ts";
import { assertRoom } from "../server/plans.ts";
import type { Scoped } from "../server/scoped.ts";
import { today } from "../server/zone.ts";
import { assertCanDelete } from "./finished.ts";
import { DIRECTIONS, type Decided, FINDINGS, type Fitted, GRADES, KINDS, type LifeRow, type Made, type MachineRow, type OpeningRow, PARTS, PLACES, REASONS, type Rec, type RecordingRow, type RoutineRow, type Sent, type SensorRow, type SpindleRow, type Step, type StepCall, type VisitRow } from "./types.ts";
import { addDays, daysFrom, sensorLabel, stepName } from "./words.ts";

/** Someone who may delete things, by their role. */
export type Deleter = Desk & { role: "owner" | "member" };
export type Desk = { id: string; userId: string | null; userName: string; data: Scoped; record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => void };
const text = (max: number, least = 0) => z.string().trim().min(least, least ? "Fill this in" : undefined).max(max);
const day = z.string().regex(/^\d{4}-\d\d-\d\d$/, "Give a date").refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d), "That day doesn't exist").refine((d) => d >= "2000-01-01", "That is too long ago");
const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const parse = <T>(s: string) => JSON.parse(s) as T;

function notAhead(ws: Desk, d: string) { if (d > today(ws)) throw new Oops(400, "That day is still to come."); }

/* Sensors */
export const NewSensor = z.object({ name: text(80, 1), kind: z.enum(keys(KINDS)), factor: z.coerce.number().positive("Must be more than zero").max(100_000), mount: text(60) });
export function addSensor(ws: Desk, s: z.infer<typeof NewSensor>): SensorRow {
  if (ws.data.list("sensor", { where: { name: s.name } }).length) throw new Oops(409, "You already have a sensor with that name.");
  const row = ws.data.insert<SensorRow>("sensor", { ...s, factor: s.kind === "g" || s.kind === "ms2" ? 1 : s.factor });
  ws.record("sensor.added", row.name);
  return row;
}
/** What one number in the file is worth in m/s2. */
const worth = (s: SensorRow) => (s.kind === "ms2" ? 1 : s.kind === "g" ? G : s.kind === "volts" ? (1000 / s.factor) * G : s.factor * G);

/* Spindles */
const NewBearing = z.object({ place: z.enum(keys(PLACES)), name: text(60), rollers: z.coerce.number(), rollerMm: z.coerce.number(), pitchMm: z.coerce.number(), angleDeg: z.coerce.number() })
  .superRefine((b, c) => { const m = impossible(b); if (m) c.addIssue({ code: "custom", message: `${b.place === "front" ? "Front" : "Rear"} bearing. ${m}` }); });
export const NewSpindle = z.object({ maker: text(80, 1), model: text(80, 1), max_rpm: z.coerce.number().int().min(100).max(200_000).nullable(), bearings: z.array(NewBearing).max(2).refine((b) => new Set(b.map((x) => x.place)).size === b.length, "Give each bearing once"), source: text(200) });
export function saveSpindle(ws: Desk, s: z.infer<typeof NewSpindle>, id?: string): SpindleRow {
  const twin = ws.data.list<SpindleRow>("spindle", { where: { maker: s.maker, model: s.model } })[0];
  if (twin && twin.id !== id) throw new Oops(409, "You already have that spindle.");
  const old = id ? ws.data.get<SpindleRow>("spindle", id, "That spindle") : null;
  const row = old ? ws.data.update<SpindleRow>("spindle", old.id, s) : ws.data.insert<SpindleRow>("spindle", s);
  ws.record(old ? "spindle.changed" : "spindle.added", `${row.maker} ${row.model}`, old ? old.bearings : undefined, row.bearings);
  return row;
}

/* Routines */
const NewStep = z.object({ place: z.enum(keys(PLACES)), spot: text(80), direction: z.enum(keys(DIRECTIONS)), rpm: z.coerce.number().min(60, "Speed must be at least 60 rpm").max(200_000), seconds: z.coerce.number().min(4, "Record for at least 4 seconds").max(30) })
  .refine((s) => (s.rpm / 60) * s.seconds >= 40, { error: (i) => { const s = i.input as Step; return `At ${s.rpm} rpm it takes at least ${Math.ceil(2400 / s.rpm)} seconds to see 40 turns`; } });
export const NewRoutine = z.object({ name: text(80, 1), steps: z.array(NewStep).min(1, "Add at least one step").max(6) });
export function addRoutine(ws: Desk, r: z.infer<typeof NewRoutine>): RoutineRow {
  if (ws.data.list("routine", { where: { name: r.name } }).length) throw new Oops(409, "You already have a routine with that name.");
  if (new Set(r.steps.map((s) => `${s.rpm}|${s.place}|${s.spot}|${s.direction}`)).size < r.steps.length) throw new Oops(400, "Two steps are the same.");
  const row = ws.data.insert<RoutineRow>("routine", r);
  ws.record("routine.added", row.name);
  return row;
}
/** Sensors, routines and spindles are never lost while something uses them. */
export function putAway(ws: Desk, table: "sensor" | "routine" | "spindle", id: string, retired?: boolean) {
  const row = ws.data.get<{ name?: string; maker?: string; model?: string }>(table, id), name = row.name ?? `${row.maker} ${row.model}`;
  const used = table === "sensor" ? ws.data.list("visit", { where: { sensor_id: id }, limit: 1 }) : ws.data.list("machine", { where: { [`${table}_id`]: id }, limit: 1 }).concat(table === "spindle" ? ws.data.list("life", { where: { spindle_id: id }, limit: 1 }) : []);
  if (table !== "spindle" && retired !== undefined) { ws.data.update(table, id, { retired }); ws.record(retired ? `${table}.retired` : `${table}.back`, name); return; }
  if (used.length) throw new Oops(409, table === "spindle" ? "A machine has this spindle, so it stays." : `This ${table} is in use. You can put it out of use instead.`);
  ws.data.remove(table, id);
  ws.record(`${table}.deleted`, name);
}

/* Machines */
export const NewMachine = z.object({ customer: text(100, 1), name: text(100, 1), make: text(100), serial: text(60), spindle_id: z.string().min(1, "Choose a spindle"), routine_id: z.string().min(1, "Choose a routine"), every: z.coerce.number().int().min(1).max(730), note: text(1000) });
export const FirstLife = z.object({ started: day, reason: z.enum(["running", "new", "rebuilt"]) });
export const machineName = (m: MachineRow) => `${m.name}, ${m.customer}`;
export function addMachine(ws: Desk, m: z.infer<typeof NewMachine>, first: z.infer<typeof FirstLife>): MachineRow {
  assertRoom(ws.id, "machines"); notAhead(ws, first.started);
  ws.data.get("spindle", m.spindle_id, "That spindle"); ws.data.get("routine", m.routine_id, "That routine");
  const row = ws.data.insert<MachineRow>("machine", m);
  ws.data.insert("life", { machine_id: row.id, spindle_id: row.spindle_id, ...first });
  ws.record("machine.added", machineName(row));
  return row;
}
export function changeMachine(ws: Desk, id: string, m: Partial<z.infer<typeof NewMachine>> & { retired?: boolean }): MachineRow {
  const old = ws.data.get<MachineRow>("machine", id, "That machine");
  if (m.spindle_id) ws.data.get("spindle", m.spindle_id, "That spindle");
  if (m.routine_id) ws.data.get("routine", m.routine_id, "That routine");
  if ((m.spindle_id ?? old.spindle_id) !== old.spindle_id && ws.data.list("visit", { where: { life_id: lives(ws, id).at(-1)!.id }, limit: 1 }).length) throw new Oops(409, "This machine has visits with that spindle. If another spindle was fitted, record it under \"Opened or changed\" first. That starts a new past, and then you can choose the new model here.");
  if ((m.routine_id ?? old.routine_id) !== old.routine_id && openVisit(ws, id)) throw new Oops(409, "Decide or delete the open visit first.");
  if (old.retired && m.retired === false) assertRoom(ws.id, "machines");
  const row = ws.data.update<MachineRow>("machine", id, m);
  if (row.spindle_id !== old.spindle_id) ws.data.update("life", lives(ws, id).at(-1)!.id, { spindle_id: row.spindle_id });
  if (m.retired !== undefined && Boolean(old.retired) !== m.retired) ws.record(m.retired ? "machine.retired" : "machine.back", machineName(row));
  else ws.record("machine.changed", machineName(row), old, row);
  return row;
}
export function deleteMachine(ws: Desk, id: string) {
  const m = ws.data.get<MachineRow>("machine", id, "That machine");
  const files = [...recordingRows(ws, id).map((r) => r.file_id), ...openings(ws, id).map((o) => o.photo_id)];
  ws.data.remove("machine", id);
  for (const f of files) if (f) deleteFile(ws.id, f);
  ws.record("machine.deleted", machineName(m));
}
export const lives = (ws: Desk, machineId: string) => ws.data.list<LifeRow>("life", { where: { machine_id: machineId }, order: "created_at" });
/** In the order they were added, which is the order of their days, except after a move to a zone further west. */
export const visits = (ws: Desk, machineId: string) => ws.data.list<VisitRow>("visit", { where: { machine_id: machineId } }).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.day.localeCompare(b.day));
export const openings = (ws: Desk, machineId: string) => ws.data.list<OpeningRow>("opening", { where: { machine_id: machineId } });
export const openVisit = (ws: Desk, machineId: string) => ws.data.list<VisitRow>("visit", { where: { machine_id: machineId, decided_at: null } })[0];
export const bearingAt = (s: SpindleRow, at: string): Fitted | null => parse<Fitted[]>(s.bearings).find((b) => b.place === at) ?? null;
const bare = (b: Fitted | null): Bearing | null => b && { rollers: b.rollers, rollerMm: b.rollerMm, pitchMm: b.pitchMm, angleDeg: b.angleDeg };

/* Visits */
export const NewVisit = z.object({ day, sensor_id: z.string().min(1, "Choose a sensor"), note: text(2000) });
export function addVisit(ws: Desk, machineId: string, v: z.infer<typeof NewVisit>): VisitRow {
  const m = ws.data.get<MachineRow>("machine", machineId, "That machine");
  if (m.retired) throw new Oops(409, "This machine is out of use. Put it back first.");
  notAhead(ws, v.day);
  if (openVisit(ws, machineId)) throw new Oops(409, "This machine already has an open visit. Decide or delete it first.");
  const s = ws.data.get<SensorRow>("sensor", v.sensor_id, "That sensor");
  if (s.retired) throw new Oops(409, "That sensor is out of use.");
  const life = lives(ws, machineId).at(-1)!;
  // Today is always taken: after a move to a zone further west, these days can still be to come.
  const now = v.day === today(ws);
  if (v.day < life.started && !now) throw new Oops(400, `This spindle's time in the machine began on ${life.started}. Give that day or a later one.`);
  const last = visits(ws, machineId).at(-1);
  if (last && v.day < last.day && !now) throw new Oops(400, `The last visit was on ${last.day}. Visits are added in order.`);
  const row = ws.data.insert<VisitRow>("visit", { ...v, machine_id: machineId, life_id: life.id, by_name: ws.userName });
  ws.record("visit.added", `${machineName(m)}, ${row.day}`);
  return row;
}
const undecided = (ws: Desk, id: string) => {
  const v = ws.data.get<VisitRow>("visit", id, "That visit");
  if (v.decided_at) throw new Oops(409, "This visit is decided. Take the decision back first.");
  return v;
};
export function deleteVisit(ws: Deleter, id: string) {
  const v = undecided(ws, id), files = ws.data.list<RecordingRow>("recording", { where: { visit_id: id } }).map((r) => r.file_id);
  assertCanDelete(ws, v.finished_at, "This visit was decided once, so it is the proof behind a call.");
  ws.data.remove("visit", id);
  for (const f of files) if (f) deleteFile(ws.id, f);
  ws.record("visit.deleted", `${machineName(ws.data.get<MachineRow>("machine", v.machine_id))}, ${v.day}`);
}

/* Recordings */
const recordingRows = (ws: Desk, machineId: string) => db().prepare("select r.*, v.life_id from recording r join visit v on v.id = r.visit_id where +r.workspace_id = ? and v.workspace_id = ? and v.machine_id = ? order by v.created_at, v.day, r.step, r.created_at, r.id").all(ws.id, ws.id, machineId) as (RecordingRow & { life_id: string })[];
/** At most this much of a recording is measured. More adds time, not certainty. */
const LONGEST = 30;
const LOOSE = 400;
export type Choice = { choose: { columns: string[] | null; rate: boolean } };
export async function addRecording(ws: Desk, visitId: string, given: { step: number; name: string; bytes: Uint8Array; column?: string; rate?: number }): Promise<RecordingRow | Choice> {
  const v = undecided(ws, visitId), m = ws.data.get<MachineRow>("machine", v.machine_id), sensor = ws.data.get<SensorRow>("sensor", v.sensor_id);
  const step = parse<Step[]>(ws.data.get<RoutineRow>("routine", m.routine_id).steps)[given.step];
  if (!step) throw new Oops(400, "The routine has no such step.");
  if (ws.data.list("recording", { where: { visit_id: visitId, step: given.step } }).length >= 3) throw new Oops(409, "This step already has three recordings. Delete one first.");
  const sha256 = createHash("sha256").update(given.bytes).digest("hex");
  const twin = db().prepare("select v.day, m.name from recording r join visit v on v.id = r.visit_id join machine m on m.id = v.machine_id where r.workspace_id = ? and r.sha256 = ? limit 1").get(ws.id, sha256) as { day: string; name: string } | undefined;
  if (twin) throw new Oops(409, `This same file is already on ${twin.name}, visit of ${twin.day}.`);
  let t;
  try { t = readRecording(given.bytes); } catch (e) { if (e instanceof Unreadable) throw new Oops(422, e.message); throw e; }
  if ((sensor.kind === "wav") !== (t.kind === "wav")) throw new Oops(422, sensor.kind === "wav" ? "This sensor is set up for WAV files, and this isn't one." : "This is a WAV file, but the sensor is set up for numbers in a table. A WAV file doesn't say what full scale is worth. Add the sensor as a WAV sensor and use that one.");
  const columns = t.columns.map((name, i) => ({ name, i })).filter((c) => c.i !== t.time);
  if (!columns.length) throw new Oops(422, "This file has only a time column.");
  const chosen = columns.length === 1 ? columns[0] : columns.find((c) => c.name === (given.column || sensor.axis));
  const rate = t.rate ?? given.rate ?? null;
  if (!chosen || !rate) return { choose: { columns: chosen ? null : columns.map((c) => c.name), rate: !rate } };
  const unit = t.units[chosen.i];
  if (unit && unit !== sensor.kind) throw new Oops(422, `The heading "${chosen.name}" says the numbers are in ${unit === "g" ? "g" : "m/s\u00b2"}, but this sensor is set up as "${KINDS[sensor.kind].toLowerCase()}". One of them is wrong, and it would make every level wrong.`);
  const by = worth(sensor), whole = t.data[chosen.i]!, x = whole.slice(0, Math.floor(LONGEST * rate)).map((n) => n * by);
  const found = troubles(x, rate, step.rpm, t.spoiled), stop = found.filter((f) => f.stop);
  if (stop.length) throw new Oops(422, stop.map((f) => f.words).join(" "));
  const seconds = x.length / rate, warnings = found.map((f) => f.words);
  if (seconds < step.seconds - 0.5) warnings.push(`The routine asks for ${step.seconds} seconds, and this one lasts ${seconds.toFixed(1)}.`);
  const bearing = bare(bearingAt(ws.data.get<SpindleRow>("spindle", m.spindle_id), step.place)), all = measure(x, rate, step.rpm, bearing);
  if (all.rpmFound && Math.abs(all.rpmFound / step.rpm - 1) > 0.02) warnings.push(`The shaft seems to turn at ${Math.round(all.rpmFound).toLocaleString("en-US")} rpm, not ${step.rpm.toLocaleString("en-US")}. Check the speed on the control.`);
  if (all.acceleration < 0.02 || all.acceleration > LOOSE) warnings.push(`The overall level is ${all.acceleration.toPrecision(2)} m/s\u00b2, which is very ${all.acceleration > 1 ? "high" : "low"} for a spindle. Check the units of the sensor.`);
  const made: Made = { ...step, sensorId: sensor.id, sensor: sensorLabel(sensor), axis: columns.length > 1 ? chosen.name : "" };
  const file = await saveFile(ws.id, ws.userId, given, ["text/csv", "text/plain", "audio/wav"]);
  const row = ws.data.insert<RecordingRow>("recording", { visit_id: visitId, step: given.step, setup: made, file_id: file.id, file_name: file.name, sha256, rate, seconds, measures: all, chart: chart(x, rate, (all.rpmFound ?? step.rpm) / 60), engine: ENGINE, sized: JSON.stringify(bearing), warnings });
  if (columns.length > 1 && sensor.axis !== chosen.name) ws.data.update("sensor", sensor.id, { axis: chosen.name });
  ws.record("recording.added", `${machineName(m)}, ${v.day}, ${stepName(step)}`);
  return row;
}
export function deleteRecording(ws: Deleter, id: string) {
  const r = ws.data.get<RecordingRow>("recording", id, "That recording"), v = undecided(ws, r.visit_id);
  assertCanDelete(ws, r.proof_at, "A call was made on this recording, so it is the proof behind it.");
  ws.data.remove("recording", id);
  if (r.file_id) deleteFile(ws.id, r.file_id);
  ws.record("recording.deleted", `${machineName(ws.data.get<MachineRow>("machine", v.machine_id))}, ${v.day}`);
}
/** Measures again when the sums or the bearing's sizes have changed since. Null when the recording isn't kept any more. */
function fresh(ws: Desk, r: RecordingRow, bearing: Bearing | null): Rec | null {
  const made = parse<Made>(r.setup), sized = JSON.stringify(bearing);
  let m = parse<Measures>(r.measures);
  if (r.engine !== ENGINE || r.sized !== sized) {
    if (!r.file_id) return null;
    const t = readRecording(readFile(ws.id, r.file_id).data), i = made.axis ? t.columns.indexOf(made.axis) : t.columns.findIndex((_, c) => c !== t.time), by = worth(ws.data.get<SensorRow>("sensor", made.sensorId));
    m = measure(t.data[i]!.slice(0, Math.floor(LONGEST * r.rate)).map((n) => n * by), r.rate, made.rpm, bearing);
    ws.data.update("recording", r.id, { measures: m, engine: ENGINE, sized });
  }
  return { id: r.id, visit: r.visit_id, step: r.step, made, rate: r.rate, seconds: r.seconds, m, chart: parse(r.chart), warnings: parse(r.warnings), file: r.file_id, name: r.file_name, proof: r.proof_at };
}
/** Every recording of a machine, oldest first, as it stands now. */
export function recordings(ws: Desk, m: MachineRow): Rec[] {
  const spindles = new Map(lives(ws, m.id).map((l) => [l.id, ws.data.get<SpindleRow>("spindle", l.spindle_id)]));
  return recordingRows(ws, m.id).map((r) => fresh(ws, r, bare(bearingAt(spindles.get(r.life_id)!, parse<Made>(r.setup).place)))).filter((r) => r !== null);
}

/* The call */
const setupOf = (r: Rec): Setup => ({ rpm: r.m.rpmFound ?? r.made.rpm, sensor: r.made.sensor, position: `${PLACES[r.made.place]}${r.made.spot ? `, ${r.made.spot}` : ""}`, direction: DIRECTIONS[r.made.direction], rate: r.rate });
const differs = (then: Rec, now: Rec): string[] => {
  const out = why(setupOf(then), setupOf(now));
  if (then.made.axis !== now.made.axis) out.push(`This one uses the column "${now.made.axis || "only one"}", the past "${then.made.axis || "only one"}".`);
  return out;
};
export function stepsOf(ws: Desk, m: MachineRow): Step[] { return parse<Step[]>(ws.data.get<RoutineRow>("routine", m.routine_id).steps); }
/** Works out the call for a visit that isn't decided yet. */
export function callOf(ws: Desk, v: VisitRow, m = ws.data.get<MachineRow>("machine", v.machine_id), all = recordings(ws, m)): Sent {
  const s = ws.data.get<SpindleRow>("spindle", ws.data.get<LifeRow>("life", v.life_id).spindle_id), order = visits(ws, m.id), at = order.findIndex((x) => x.id === v.id);
  // The past is fixed: only visits that a person named good, of this same spindle, before this day. It never rolls forward by itself.
  const good = order.slice(0, at).filter((x) => x.life_id === v.life_id && x.good && x.decided_at);
  const others = ws.data.list<MachineRow>("machine", { where: { spindle_id: m.spindle_id, retired: 0 } }).filter((o) => o.id !== m.id).map((o) => recordings(ws, o));
  const steps = stepsOf(ws, m).map((step, i): StepCall => {
    const now = all.filter((r) => r.visit === v.id && r.step === i), bearing = bearingAt(s, step.place), none = { apart: { n: 0, why: [] }, among: null, sized: !!bearing, bearing, pastDays: [], pastIds: [], recordings: now.map((r) => r.id) };
    if (!now.length) return { step, call: null, grade: "cannot", ...none };
    const pasts: Rec[] = [], days: string[] = [], reasons = new Map<string, number>();
    let apart = 0;
    for (const g of good) {
      const theirs = all.filter((r) => r.visit === g.id), match = theirs.find((r) => !differs(r, now[0]!).length);
      if (match) { pasts.push(match); days.push(g.day); continue; }
      // Only a recording meant for the same place and about the same speed counts as one that should have matched.
      const near = theirs.filter((r) => r.step === i).sort((a, b) => differs(a, now[0]!).length - differs(b, now[0]!).length)[0];
      if (near) { apart++; for (const w of differs(near, now[0]!)) reasons.set(w, (reasons.get(w) ?? 0) + 1); }
    }
    const call = judge(now.map((r) => r.m), pasts.map((r) => r.m), limits);
    const grade: Grade = call.grade === "no-past" && apart > 0 ? "cannot" : call.grade;
    const peers = others.map((rs) => rs.filter((r) => !differs(r, now[0]!).length).at(-1)).filter((r) => r !== undefined);
    const rank = (level: "slow" | "high") => place(now[0]!.m.level[level], peers.map((p) => p.m.level[level]));
    return { step, call, grade, ...none, pastDays: days, pastIds: pasts.map((p) => p.id), apart: { n: apart, why: [...reasons.keys()].slice(0, 4) }, among: peers.length >= 2 ? { speed: rank("slow"), high: rank("high") } : null };
  });
  return { grade: worst(steps.map((x) => x.grade)), steps };
}
/** The call as it was decided, or as it stands now. */
export const sentOf = (ws: Desk, v: VisitRow, m?: MachineRow, all?: Rec[]): Sent => (v.sent ? parse<Sent>(v.sent) : callOf(ws, v, m, all));
/** Whether a visit is offered as part of the good past. The engineer has the last word. */
export function offerGood(ws: Desk, v: VisitRow, sent: Sent): boolean {
  const have = visits(ws, v.machine_id).filter((x) => x.life_id === v.life_id && x.good).length;
  return have < 4 && (sent.grade === "fine" || sent.grade === "no-past");
}
export const Decision = z.object({ grade: z.enum(["fine", "watch", "look"]).nullable(), reason: text(1000), good: z.boolean() });
export function decide(ws: Desk, id: string, d: z.infer<typeof Decision>): VisitRow {
  const v = undecided(ws, id), m = ws.data.get<MachineRow>("machine", v.machine_id), sent = callOf(ws, v, m);
  if (sent.steps.every((s) => !s.call)) throw new Oops(400, "Add at least one recording first.");
  const ours = sent.grade === "no-past" || sent.grade === "cannot" ? null : sent.grade;
  if (d.grade !== ours && !d.reason) throw new Oops(400, "Your call differs from ours. Say why, so that it can be read later.");
  if (d.good && d.grade === "look") throw new Oops(400, "A visit that you call \"Look inside soon\" can't be part of the good past.");
  const row = ws.data.update<VisitRow>("visit", id, { sent, grade: d.grade, reason: d.reason, good: d.good, decided_by: ws.userName, decided_at: new Date().toISOString(), decided_on: today(ws) });
  ws.record("visit.decided", `${machineName(m)}, ${v.day}`, GRADES[sent.grade], d.grade ? GRADES[d.grade] : "No grade");
  if (d.good) ws.record("visit.good", `${machineName(m)}, ${v.day}`);
  return row;
}
export function takeBack(ws: Desk, id: string): VisitRow {
  const v = ws.data.get<VisitRow>("visit", id, "That visit"), m = ws.data.get<MachineRow>("machine", v.machine_id);
  if (!v.decided_at) throw new Oops(409, "This visit isn't decided.");
  if (visits(ws, m.id).at(-1)!.id !== id) throw new Oops(409, "Only the latest visit can be taken back. The later ones rest on it.");
  if (openings(ws, m.id).some((o) => o.visit_id === id)) throw new Oops(409, "The spindle was opened after this call, so the call stays as it was.");
  const row = ws.data.update<VisitRow>("visit", id, { sent: null, grade: null, reason: "", good: 0, decided_by: null, decided_at: null, decided_on: null });
  ws.record("visit.reopened", `${machineName(m)}, ${v.day}`, { call: v.grade ? GRADES[v.grade] : "No grade", program: GRADES[sentOf(ws, v, m).grade], reason: v.reason, by: v.decided_by, on: v.decided_on });
  return row;
}
export function nameGood(ws: Desk, id: string, good: boolean): VisitRow {
  const v = ws.data.get<VisitRow>("visit", id, "That visit");
  if (!v.decided_at) throw new Oops(409, "Decide this visit first.");
  if (good && v.grade === "look") throw new Oops(400, "A visit that you called \"Look inside soon\" can't be part of the good past.");
  ws.record(good ? "visit.good" : "visit.notgood", `${machineName(ws.data.get<MachineRow>("machine", v.machine_id))}, ${v.day}`);
  return ws.data.update<VisitRow>("visit", id, { good });
}

/* What was found inside */
export const NewOpening = z.object({ day, finding: z.enum(keys(FINDINGS)), part: z.enum(["", ...keys(PARTS), "several"]), after: z.enum(["new", "rebuilt", "opened"]), note: text(2000) });
export async function addOpening(ws: Desk, machineId: string, o: z.infer<typeof NewOpening>, photo?: File | { name: string; bytes: Uint8Array }): Promise<OpeningRow> {
  const m = ws.data.get<MachineRow>("machine", machineId, "That machine");
  if (openVisit(ws, machineId)) throw new Oops(409, "Decide or delete the open visit first.");
  notAhead(ws, o.day);
  const life = lives(ws, machineId).at(-1)!, last = visits(ws, machineId).at(-1);
  if (o.day !== today(ws) && (o.day < life.started || (last && o.day < last.day))) throw new Oops(400, "That day is before the last visit or before this spindle was fitted.");
  // The call that the finding stands beside: the last graded one on this same spindle.
  const beside = visits(ws, machineId).filter((v) => v.life_id === life.id && v.grade).at(-1);
  const saved = photo ? await saveFile(ws.id, ws.userId, photo, ["image/png", "image/jpeg", "image/webp"]) : null;
  const row = ws.data.insert<OpeningRow>("opening", { ...o, part: o.finding === "bearing" ? o.part : "", machine_id: machineId, life_id: life.id, visit_id: beside?.id ?? null, photo_id: saved?.id ?? null, by_name: ws.userName });
  ws.data.insert("life", { machine_id: machineId, spindle_id: m.spindle_id, started: o.day, reason: o.after });
  ws.record("opening.added", `${machineName(m)}, ${o.day}`, beside?.grade ? GRADES[beside.grade] : undefined, FINDINGS[o.finding]);
  return row;
}
export function deleteOpening(ws: Deleter, id: string) {
  const o = ws.data.get<OpeningRow>("opening", id, "That finding"), life = lives(ws, o.machine_id).at(-1)!;
  if (openings(ws, o.machine_id).at(-1)!.id !== id || visits(ws, o.machine_id).some((v) => v.life_id === life.id)) throw new Oops(409, "There are visits after this one, so it stays.");
  assertCanDelete(ws, o.created_at, "What was found inside is proof.", "take it out");
  ws.data.remove("opening", id); ws.data.remove("life", life.id);
  if (o.photo_id) deleteFile(ws.id, o.photo_id);
  ws.record("opening.deleted", `${machineName(ws.data.get<MachineRow>("machine", o.machine_id))}, ${o.day}`);
}
export type Tally = { grade: Decided; opened: number; bearing: number; other: number; nothing: number };
/** From the firm's own openings only. Those without a known finding or without a graded call are left out and counted apart. */
export function track(ws: Desk): { rows: Tally[]; left: number; list: { o: OpeningRow; m: MachineRow; v: VisitRow | null }[] } {
  const all = ws.data.list<OpeningRow>("opening", { desc: true, limit: 5000 }).map((o) => ({ o, m: ws.data.get<MachineRow>("machine", o.machine_id), v: o.visit_id ? (ws.data.find<VisitRow>("visit", o.visit_id) ?? null) : null }));
  const counted = all.filter((x) => x.v?.grade && x.o.finding !== "unknown");
  const rows = (["look", "watch", "fine"] as const).map((grade) => { const mine = counted.filter((x) => x.v!.grade === grade), n = (f: string) => mine.filter((x) => x.o.finding === f).length; return { grade, opened: mine.length, bearing: n("bearing"), other: n("other"), nothing: n("nothing") }; });
  return { rows, left: all.length - counted.length, list: all.sort((a, b) => b.o.day.localeCompare(a.o.day)) };
}

/* The board */
export type Card = { m: MachineRow; spindle: SpindleRow; last: VisitRow | null; open: VisitRow | null; grade: Grade | null; due: string; late: number; opened: OpeningRow | null };
export function board(ws: Desk): Card[] {
  const spindles = new Map(ws.data.list<SpindleRow>("spindle", { limit: 5000 }).map((s) => [s.id, s])), now = today(ws);
  return ws.data.list<MachineRow>("machine", { where: { retired: 0 }, limit: 5000 }).map((m) => {
    const vs = visits(ws, m.id), life = lives(ws, m.id).at(-1)!, open = vs.find((v) => !v.decided_at) ?? null, last = vs.filter((v) => v.decided_at && v.life_id === life.id).at(-1) ?? null;
    const due = last ? addDays(last.day, m.every) : now;
    return { m, spindle: spindles.get(m.spindle_id)!, last, open, grade: last ? (last.grade ?? parse<Sent>(last.sent!).grade) : null, due, late: daysFrom(due, now), opened: openings(ws, m.id).at(-1) ?? null };
  });
}

