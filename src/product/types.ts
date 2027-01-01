import type { Bearing, Part } from "../engine/bearing.ts";
import type { Call, Grade } from "../engine/call.ts";
import type { Chart } from "../engine/chart.ts";
import type { Measures } from "../engine/measure.ts";

export const PLACES = { front: "front bearing", rear: "rear bearing" } as const;
export const DIRECTIONS = { upright: "upright, across the shaft", level: "level, across the shaft", along: "along the shaft" } as const;
export const KINDS = { g: "Numbers in g", ms2: "Numbers in m/s²", volts: "Numbers in volts", wav: "WAV sound file" } as const;
export const REASONS = { running: "Already running when you started", new: "New spindle", rebuilt: "Rebuilt spindle", opened: "Opened and closed again" } as const;
export const FINDINGS = { bearing: "Bearing damage", other: "Another fault", nothing: "Nothing wrong", unknown: "Not told" } as const;
export const PARTS: Record<Part, string> = { outer: "outer ring", inner: "inner ring", roller: "balls or rollers", cage: "cage" };
export type Place = keyof typeof PLACES;
export type Decided = "fine" | "watch" | "look";
export const GRADES: Record<Grade, string> = { fine: "Fine", watch: "Watch", look: "Look inside soon", "no-past": "Not enough past yet", cannot: "Can't compare" };
/** Never says that a machine is safe to run, or when it will fail. */
export const MEANS: Record<Grade, string> = {
  fine: "Close to this spindle's own good past. It doesn't mean that the machine is safe to run.",
  watch: "Something has changed or stands out. Record again sooner than planned.",
  look: "A bearing pattern that wasn't there before, and a rise with it. Plan to open the spindle and check.",
  "no-past": "There are too few good recordings of this spindle to say what is usual for it.",
  cannot: "The recordings can't be held against the past, so there is no grade.",
};

export type Fitted = Bearing & { place: Place; name: string };
export type Step = { place: Place; spot: string; direction: keyof typeof DIRECTIONS; rpm: number; seconds: number };
export type SensorRow = { id: string; name: string; kind: keyof typeof KINDS; factor: number; mount: string; axis: string; retired: number };
export type SpindleRow = { id: string; maker: string; model: string; max_rpm: number | null; bearings: string; source: string };
export type RoutineRow = { id: string; name: string; steps: string; retired: number };
export type MachineRow = { id: string; customer: string; name: string; make: string; serial: string; spindle_id: string; routine_id: string; every: number; note: string; retired: number; created_at: string };
export type LifeRow = { id: string; machine_id: string; spindle_id: string; started: string; reason: keyof typeof REASONS };
export type VisitRow = { id: string; machine_id: string; life_id: string; sensor_id: string; day: string; by_name: string; note: string; sent: string | null; grade: Decided | null; reason: string; decided_by: string | null; decided_at: string | null; decided_on: string | null; finished_at: string | null; good: number; answer: "seen" | "call" | null; answered_at: string | null; created_at: string };
export type RecordingRow = { id: string; visit_id: string; step: number; setup: string; file_id: string | null; file_name: string; sha256: string; rate: number; seconds: number; measures: string; chart: string; engine: number; sized: string; warnings: string; created_at: string; proof_at: string | null };
export type OpeningRow = { id: string; machine_id: string; life_id: string; visit_id: string | null; day: string; finding: keyof typeof FINDINGS; part: string; after: "new" | "rebuilt" | "opened"; note: string; photo_id: string | null; by_name: string; created_at: string };

/** How one recording was made, kept with it. */
export type Made = Step & { sensorId: string; sensor: string; axis: string };
export type Rec = { id: string; visit: string; step: number; made: Made; rate: number; seconds: number; m: Measures; chart: Chart; warnings: string[]; file: string | null; name: string; proof: string | null };
export type StepCall = {
  step: Step;
  /** Null when nothing was recorded at this step. */
  call: Call | null;
  grade: Grade;
  recordings: string[];
  /** Days of the good captures that the call rests on. */
  pastDays: string[];
  pastIds: string[];
  /** Good captures that can't be compared, and why. */
  apart: { n: number; why: string[] };
  /** Among the firm's other machines with the same spindle and routine. */
  among: { speed: { rank: number; of: number }; high: { rank: number; of: number } } | null;
  sized: boolean;
  /** The sizes that were used, so that a decided call can be read years later. */
  bearing: Fitted | null;
};
export type Sent = { grade: Grade; steps: StepCall[] };
