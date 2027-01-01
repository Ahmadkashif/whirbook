// The made-up story behind the sample workspace. Every firm, person, spindle and recording in it is invented.
import type { Part } from "../engine/bearing.ts";
import { dice, made } from "../engine/made.ts";
import { G } from "../engine/read.ts";
import type { Decided, Fitted, FINDINGS, OpeningRow, Step } from "./types.ts";

export const FULL = 50; // g at full scale in the sample WAV files
export const RATE = 25_600, SECONDS = 5;
export const FRONT: Fitted = { place: "front", name: "70 mm bore pair, 15 degrees (made up)", rollers: 19, rollerMm: 12.7, pitchMm: 90, angleDeg: 15 };
export const REAR: Fitted = { place: "rear", name: "60 mm bore pair, 15 degrees (made up)", rollers: 18, rollerMm: 11.1, pitchMm: 77.5, angleDeg: 15 };
export const STEPS: Step[] = [
  { place: "front", spot: "12 o'clock, on the flat", direction: "upright", rpm: 3000, seconds: 5 },
  { place: "rear", spot: "12 o'clock, on the cover", direction: "upright", rpm: 3000, seconds: 5 },
];

/** One recording: hiss and once-per-turn shake against usual, and a damaged spot if there is one. */
export type Shot = { step: 0 | 1; seed: number; noise?: number; shaft?: number; hit?: number; part?: Part };
export type Day = { ago: number; shots: Shot[]; by: string; note?: string; sensor?: 1; decide?: { grade?: Decided | null; reason?: string; good?: boolean } };
export type Life = { spindle: 0 | 1; days: Day[]; ago: number; reason: "running" | "new" | "rebuilt"; end?: { ago: number; finding: keyof typeof FINDINGS; part?: string; after: OpeningRow["after"]; note: string } };
export type Tale = { customer: string; name: string; make: string; serial: string; every?: number; note?: string; lives: Life[]; answer?: "seen" | "call" };

let seed = 100;
const quiet = (step: 0 | 1, more: Partial<Shot> = {}): Shot => { seed++; const r = dice(seed); return { step, seed, noise: 0.93 + 0.14 * r(), shaft: 0.85 + 0.3 * r(), ...more }; };
/** Both bearings, the second one always quiet. Two recordings each when `twice`. */
const both = (front: Partial<Shot> = {}, twice = false, rear: Partial<Shot> = {}): Shot[] => (twice ? [quiet(0, front), quiet(0, front), quiet(1, rear), quiet(1, rear)] : [quiet(0, front), quiet(1, rear)]);
const D = "Dana (sample)", R = "Rui (sample)";
const calm = (ago: number, by = D, good = true): Day => ({ ago, by, shots: both(), decide: { good } });
const worn = (hit: number, part: Part = "inner") => ({ hit, part });

export const TALES: Tale[] = [
  { customer: "Ridgeway Gear Works", name: "VMC 2", make: "Brindle VM-3", serial: "BR-30417", every: 60, lives: [{ spindle: 0, ago: 640, reason: "new", days: [
    calm(630), calm(540), calm(450, R), calm(360), calm(270, D, false), calm(190, R, false),
    { ago: 95, by: D, note: "Operator says the sound has changed on finishing cuts.", shots: both(worn(5), true), decide: { grade: "watch", reason: "The pattern is new but no level has gone up with it. Back in six weeks." } },
    { ago: 2, by: D, note: "Warmed up for 15 minutes. No tool in the taper.", shots: both(worn(26), true) }] }] },
  { customer: "Ridgeway Gear Works", name: "VMC 4", make: "Brindle VM-3", serial: "BR-30418", answer: "seen", lives: [{ spindle: 0, ago: 640, reason: "running", days: [calm(630), calm(540), calm(450), calm(360, R), calm(180, R, false), { ago: 12, by: D, shots: both({}, true), decide: {} }] }] },
  { customer: "Tallow Street Tooling", name: "Mill 7", make: "Oxbow 850", serial: "OX-1187", lives: [
    { spindle: 0, ago: 720, reason: "running", days: [calm(700), calm(610, R), calm(520), { ago: 205, by: R, shots: both(worn(30, "outer"), true), decide: {} }], end: { ago: 190, finding: "bearing", part: "outer", after: "rebuilt", note: "Front pair: flaking on one outer ring. Rear pair clean. Both pairs replaced." } },
    { spindle: 0, ago: 190, reason: "rebuilt", days: [calm(186, R), { ago: 60, by: R, shots: both(), decide: { good: true } }] }] },
  { customer: "Harbor Pin and Shaft", name: "Lathe 3", make: "Kestrel T-20", serial: "KT-0932", note: "Bought used last spring.", lives: [{ spindle: 0, ago: 400, reason: "running", days: [{ ago: 1, by: R, note: "First visit to this machine.", shots: both({ hit: 16, part: "inner" }, true) }] }] },
  { customer: "Coldbrook Castings", name: "HMC 1", make: "Oxbow H-500", serial: "OX-2240", every: 90, lives: [{ spindle: 0, ago: 500, reason: "running", days: [calm(480), calm(390), calm(300, R), { ago: 0, by: R, sensor: 1, note: "The usual sensor was on another job.", shots: both({}, true) }] }] },
  { customer: "Coldbrook Castings", name: "VMC 1", make: "Brindle VM-5", serial: "BR-51102", every: 60, answer: "call", lives: [{ spindle: 0, ago: 500, reason: "running", days: [calm(480), calm(390), calm(300, R), { ago: 83, by: R, shots: both({ shaft: 9 }, true), decide: {} }] }] },
  { customer: "Pinch Point Millwork", name: "Router 5", make: "Lintel R-2", serial: "LR-7741", lives: [{ spindle: 1, ago: 420, reason: "running", days: [calm(400), calm(310), calm(220, R), { ago: 41, by: R, shots: both({}, true), decide: {} }] }] },
  { customer: "Pinch Point Millwork", name: "Router 6", make: "Lintel R-2", serial: "LR-7742", lives: [
    { spindle: 0, ago: 760, reason: "running", days: [calm(750), calm(660), calm(570, R), { ago: 330, by: D, shots: both(worn(24), true), decide: {} }], end: { ago: 322, finding: "bearing", part: "inner", after: "new", note: "Inner ring marked all the way round. New spindle fitted." } },
    { spindle: 0, ago: 322, reason: "new", days: [calm(318, R), calm(230, D), calm(140, R), calm(50, R)] }] },
  { customer: "Tallow Street Tooling", name: "Mill 9", make: "Oxbow 850", serial: "OX-1192", lives: [
    { spindle: 0, ago: 700, reason: "running", days: [calm(690), calm(600), calm(510, R), { ago: 260, by: R, shots: both({ hit: 28, part: "outer" }, true), decide: {} }], end: { ago: 251, finding: "other", after: "opened", note: "Bearings clean. A loose drawbar spring was knocking once for every few turns." } },
    { spindle: 0, ago: 251, reason: "rebuilt", days: [calm(250, R), calm(160, D), calm(70, R)] }] },
  { customer: "Harbor Pin and Shaft", name: "Lathe 1", make: "Kestrel T-20", serial: "KT-0711", lives: [
    { spindle: 0, ago: 800, reason: "running", days: [calm(790), calm(700), calm(610, R), { ago: 420, by: D, shots: both(worn(22), true), decide: {} }], end: { ago: 411, finding: "bearing", part: "inner", after: "rebuilt", note: "Front pair worn. Rebuilt by the spindle shop." } },
    { spindle: 0, ago: 411, reason: "rebuilt", days: [calm(405), calm(310, R), calm(210), { ago: 66, by: D, shots: both({ noise: 5 }, true), decide: {} }], end: { ago: 58, finding: "nothing", after: "opened", note: "Clean inside. The coolant pump next to it had a bad bearing of its own." } },
    { spindle: 0, ago: 58, reason: "rebuilt", days: [calm(55)] }] },
];

/** A recording from the recipe, as the bytes of a 16-bit WAV file. */
export function wav(s: Shot): Uint8Array {
  const x = made({ seed: s.seed * 7919, rate: RATE, seconds: SECONDS, rpm: 3000 * (0.9985 + 0.003 * dice(s.seed)()), shaft: 1.6 * (s.shaft ?? 1), noise: 2 * (s.noise ?? 1), ring: 6400, ...(s.hit ? { spot: { bearing: s.step ? REAR : FRONT, part: s.part ?? "inner", hit: s.hit } } : {}) });
  const out = new Uint8Array(44 + x.length * 2), v = new DataView(out.buffer), tag = (at: number, t: string) => { for (let i = 0; i < 4; i++) out[at + i] = t.charCodeAt(i); };
  tag(0, "RIFF"); v.setUint32(4, 36 + x.length * 2, true); tag(8, "WAVE"); tag(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tag(36, "data"); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round((x[i]! / (FULL * G)) * 32768))), true);
  return out;
}
export const shots = () => TALES.flatMap((t) => t.lives.flatMap((l) => l.days.flatMap((d) => d.shots.map((s) => ({ s, sized: l.spindle === 0 })))));

/** Files to try the upload with. */
export const TRY: Record<string, { words: string; shot: Shot }> = {
  "sample-front-1.wav": { words: "Front bearing, first", shot: { step: 0, seed: 901 } },
  "sample-front-2.wav": { words: "Front bearing, second", shot: { step: 0, seed: 902 } },
  "sample-front-worn-1.wav": { words: "Front bearing with a damaged spot, first", shot: { step: 0, seed: 903, hit: 26, part: "inner" } },
  "sample-front-worn-2.wav": { words: "Front bearing with a damaged spot, second", shot: { step: 0, seed: 904, hit: 26, part: "inner" } },
  "sample-rear-1.wav": { words: "Rear bearing, first", shot: { step: 1, seed: 905 } },
  "sample-rear-2.wav": { words: "Rear bearing, second", shot: { step: 1, seed: 906 } },
};
