// A small made-up service firm: one sensor, one routine, one spindle and its machines, through the real addresses.
import { made } from "@/engine/made";
import { FRONT, REAR, type Shot, STEPS, wav } from "@/product/story";
import { addDays } from "@/product/words";
import { today } from "@/server/zone";
import type { Browser } from "./helpers";

let n = 0;
export const day = (ago: number) => addDays(today({ id: "none, so New York" }), -ago);
export const form = (fields: Record<string, string | number | File>) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.set(k, v instanceof File ? v : String(v)); return f; };
/** Everything a machine needs before it can be added. */
export async function shop(p: Browser, { sized = true, steps = STEPS.slice(0, 1) } = {}) {
  const tag = ++n;
  const { sensor } = await p.ok("POST", "/api/sensors", { name: `Stick ${tag}`, kind: "wav", factor: 50, mount: "magnet" });
  const { routine } = await p.ok("POST", "/api/routines", { name: `Routine ${tag}`, steps });
  const { spindle } = await p.ok("POST", "/api/spindles", { maker: "Larch", model: `LS-${tag}`, max_rpm: 12000, bearings: sized ? [FRONT, REAR] : [], source: "Sheet" });
  return { sensor: sensor.id as string, routine: routine.id as string, spindle: spindle.id as string };
}
export const machineBody = (s: { routine: string; spindle: string }, name: string, more = {}) => ({ customer: "Ridgeway", name, make: "", serial: "", spindle_id: s.spindle, routine_id: s.routine, every: 90, note: "", started: day(700), reason: "running", ...more });
export async function addMachine(p: Browser, name = "VMC 1", more = {}) { const s = await shop(p); const { machine } = await p.ok("POST", "/api/machines", machineBody(s, name, more)); return { ...s, id: machine.id as string }; }
export const wavFile = (shot: Partial<Shot> = {}) => { const s = { step: 0, seed: 5000 + ++n, ...shot } as Shot; return new File([new Uint8Array(wav(s))], `take-${s.seed}.wav`, { type: "audio/wav" }); };
export const send = (p: Browser, visit: string, file: File, more = {}) => p.call("POST", `/api/visits/${visit}/recordings`, form({ step: 0, ...more, file }));
export async function startVisit(p: Browser, m: { id: string; sensor: string }, ago = 0, sensor = m.sensor) { return (await p.ok("POST", `/api/machines/${m.id}/visits`, { day: day(ago), sensor_id: sensor, note: "" })).visit.id as string; }
/** A visit with recordings and a decision. */
export async function visit(p: Browser, m: { id: string; sensor: string }, ago: number, shots: Partial<Shot>[] = [{}], decision: object | null = { grade: null, reason: "", good: true }) {
  const id = await startVisit(p, m, ago);
  for (const s of shots) { const r = await send(p, id, wavFile(s), { step: s.step ?? 0 }); if (!r.ok) throw new Error(await r.text()); }
  if (decision) await p.ok("POST", `/api/visits/${id}/decision`, decision);
  return id;
}
/** Three good visits, enough for a grade. */
export async function past(p: Browser, m: { id: string; sensor: string }) { return [await visit(p, m, 300), await visit(p, m, 200), await visit(p, m, 100)]; }
export const table = (o: { head?: string; rate?: number; rows?: (x: number, i: number) => string; seconds?: number; seed?: number } = {}) => {
  const rate = o.rate ?? 12_800, x = made({ seed: o.seed ?? 5000 + ++n, rate, seconds: o.seconds ?? 5, rpm: 3000, shaft: 1.6, noise: 2, ring: 4200 });
  return new File([`${o.head ?? "time,g"}\n${Array.from(x, (v, i) => (o.rows ?? ((a, j) => `${(j / rate).toFixed(7)},${(a / 9.80665).toFixed(6)}`))(v, i)).join("\n")}\n`], "take.csv", { type: "text/csv" });
};
