import { createHash } from "node:crypto";
import { record } from "../server/audit.ts";
import { saveFile } from "../server/files.ts";
import { today } from "../server/zone.ts";
import type { Scoped } from "../server/scoped.ts";
import { addMachine, addOpening, addRoutine, addSensor, addVisit, decide, type Desk, nameGood, offerGood, saveSpindle, sentOf } from "./desk.ts";
import sample from "./sample.json" with { type: "json" };
import { FRONT, FULL, RATE, REAR, SECONDS, STEPS, TALES, TRY, wav } from "./story.ts";
import type { MachineRow, SpindleRow, VisitRow } from "./types.ts";
import { addDays, sensorLabel } from "./words.ts";

export function sampleRecording(name: string) {
  const t = Object.hasOwn(TRY, name) ? TRY[name] : undefined;
  return t && { name, bytes: wav(t.shot) as Uint8Array<ArrayBuffer> };
}

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const as = (userName: string): Desk => ({ id, userId: null, userName, data, record: (...a) => record({ workspaceId: id, userId: null, userName }, ...a) }), ws = as("Sample Owner"), day = today({ id });
  const sensors = [addSensor(ws, { name: "Stick sensor A", kind: "wav", factor: FULL, mount: "on the magnet foot" }), addSensor(ws, { name: "Stick sensor B", kind: "wav", factor: FULL, mount: "on the magnet foot" })];
  addSensor(ws, { name: "Lab sensor", kind: "volts", factor: 100, mount: "screwed on" });
  const spindles: SpindleRow[] = [
    saveSpindle(ws, { maker: "Quarry Lane (made up)", model: "QL-70", max_rpm: 12000, bearings: [FRONT, REAR], source: "Made up for this sample" }),
    saveSpindle(ws, { maker: "Lintel (made up)", model: "R-24 router spindle", max_rpm: 24000, bearings: [], source: "" }),
  ];
  const routine = addRoutine(ws, { name: "Warm spindle, no tool, 3,000 rpm", steps: STEPS }), all = sample.all as unknown as Record<string, { m: unknown; c: unknown }>;
  for (const t of TALES) {
    let m: MachineRow | undefined;
    for (const [li, life] of t.lives.entries()) {
      if (!m) m = addMachine(ws, { customer: t.customer, name: t.name, make: t.make, serial: t.serial, spindle_id: spindles[life.spindle]!.id, routine_id: routine.id, every: t.every ?? 120, note: t.note ?? "" }, { started: addDays(day, -life.ago), reason: life.reason });
      for (const [di, d] of life.days.entries()) {
        const who = as(d.by), sensor = sensors[d.sensor ?? 0]!, v = addVisit(who, m.id, { day: addDays(day, -d.ago), sensor_id: sensor.id, note: d.note ?? "" });
        const latest = li === t.lives.length - 1 && di === life.days.length - 1, count = [0, 0];
        for (const s of d.shots) {
          const name = `${t.name} ${addDays(day, -d.ago)} ${s.step ? "rear" : "front"} ${++count[s.step]!}.wav`.replace(/ /g, "-").toLowerCase();
          // Only the newest recordings are kept as files, so that a sample stays small.
          const bytes = latest ? wav(s) : null, file = bytes ? await saveFile(id, null, { name, bytes }) : null, { m: measures, c: chart } = all[s.seed]!, b = life.spindle ? null : s.step ? REAR : FRONT;
          data.insert("recording", { visit_id: v.id, step: s.step, setup: { ...STEPS[s.step]!, sensorId: sensor.id, sensor: sensorLabel(sensor), axis: "" }, file_id: file?.id ?? null, file_name: name, sha256: createHash("sha256").update(bytes ?? name).digest("hex"), rate: RATE, seconds: SECONDS, measures, chart, engine: sample.engine, sized: JSON.stringify(b && { rollers: b.rollers, rollerMm: b.rollerMm, pitchMm: b.pitchMm, angleDeg: b.angleDeg }), warnings: [] });
        }
        if (!d.decide) continue;
        const sent = sentOf(who, v, m), ours = sent.grade === "no-past" || sent.grade === "cannot" ? null : sent.grade, good = offerGood(who, v, sent);
        const row: VisitRow = decide(who, v.id, { grade: d.decide.grade === undefined ? ours : d.decide.grade, reason: d.decide.reason ?? "", good });
        if (latest && t.answer) data.update("visit", row.id, { answer: t.answer, answered_at: `${addDays(day, -d.ago + 1)}T14:10:00.000Z` });
        if (d.decide.good === false && good) nameGood(who, v.id, false);
      }
      if (life.end) await addOpening(ws, m.id, { day: addDays(day, -life.end.ago), finding: life.end.finding, part: (life.end.part ?? "") as "", after: life.end.after, note: life.end.note });
    }
  }
}
