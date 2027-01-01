import type { Part } from "./bearing.ts";
import type { Measures, Pattern } from "./measure.ts";

export type Level = keyof Measures["level"];
export const levels: Level[] = ["slow", "shaft", "middle", "high", "knock"];

/** How a recording was made. All of it must match before two recordings are compared. */
export type Setup = { rpm: number; sensor: string; position: string; direction: string; rate: number };

export type Limits = {
  /** Normal spread between good captures, in decibels, from the tuning rigs. A short past is pulled towards it. */
  spread: Record<Level, number>;
  /** The least rise that counts, in decibels, however steady the past looks. */
  least: Record<Level, number>;
  /** A line stands clear when it is this far over the noise beside it. */
  line: number;
  /** Average height of the lines before we call it a bearing pattern. */
  strength: number;
  /** The same with no past to compare with, or when the past had it too. */
  strong: number;
  /** How much stronger than the past a pattern must be to count as new. */
  growth: number;
  /** Good captures needed before "fine" can be said. */
  past: number;
};
/** Set on the tuning rigs, then frozen. See docs/FROZEN.md. */
export const limits: Limits = {
  spread: { slow: 3, shaft: 5, middle: 2.5, high: 2.5, knock: 1 },
  least: { slow: 6, shaft: 6, middle: 6, high: 6, knock: 3 },
  line: 10, strength: 10, strong: 12, growth: 4, past: 3,
};

export type Grade = "fine" | "watch" | "look" | "no-past" | "cannot";
export type Change = { level: Level; now: number; past: number; change: number; allowed: number; up: boolean };
export type Seen = { part: Part; strength: number; pastStrength: number | null; clear: boolean; isNew: boolean; pattern: Pattern };
export type Call = {
  grade: Grade;
  /** How many good captures the call rests on. */
  past: number;
  /** How many recordings were taken this time. */
  now: number;
  changes: Change[];
  seen: Seen[];
  /** Something was up in one recording, but not in all of them. */
  unsettled: boolean;
  /** Only one recording, so a rise still has to be confirmed. */
  again: boolean;
};

const mid = (a: number[]) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1]! : (s[n / 2 - 1]! + s[n / 2]!) / 2; };
const spread = (a: number[]) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return a.length < 2 ? 0 : Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
/** Student's t, one side, 1 in 200, by degrees of freedom from 5 up. */
const t200 = [4.032, 3.707, 3.499, 3.355, 3.25, 3.169, 3.106, 3.055, 3.012, 2.977, 2.947];
/** The rig spread counts as much as this many captures' worth of evidence. */
const lent = 4;
/**
 * How far one new capture may sit above good ones before it is a rise. Five levels are looked at for each step,
 * so each is held to 1 in 200, which keeps the five together near 1 in 40.
 */
export function allowance(before: number[], level: Level, l: Limits): number {
  const own = before.length - 1, s = Math.sqrt((lent * l.spread[level] ** 2 + own * spread(before) ** 2) / (lent + own));
  return Math.max(l.least[level], (t200[lent + own - 5] ?? 2.92) * s * Math.sqrt(1 + 1 / before.length));
}

export function why(past: Setup, now: Setup): string[] {
  const out: string[] = [];
  if (Math.abs(now.rpm / past.rpm - 1) > 0.02) out.push(`This one was taken at ${say(now.rpm)} rpm, the past at ${say(past.rpm)} rpm.`);
  if (now.sensor !== past.sensor) out.push(`This one was taken with ${now.sensor}, the past with ${past.sensor}.`);
  if (now.position !== past.position) out.push(`The sensor was at "${now.position}", and at "${past.position}" in the past.`);
  if (now.direction !== past.direction) out.push(`The sensor pointed ${now.direction}, and ${past.direction} in the past.`);
  if (Math.abs(now.rate / past.rate - 1) > 0.01) out.push(`This one has ${say(now.rate)} samples a second, the past ${say(past.rate)}.`);
  return out;
}
const say = (n: number) => Math.round(n).toLocaleString("en-US");

/**
 * One step of the routine: recordings made just now against the captures named as good.
 * `now` holds one recording, or several taken one after the other without moving the sensor.
 */
export function judge(now: Measures[], past: Measures[], l: Limits = limits): Call {
  const enough = past.length >= l.past;
  const changes = levels.map((level): Change => {
    const before = past.map((m) => m.level[level]), today = now.map((m) => m.level[level]);
    const usual = before.length ? mid(before) : NaN;
    const allowed = enough ? allowance(before, level, l) : l.least[level];
    // The smallest of today's recordings has to be up. One knock on the table must not make a call.
    return { level, now: mid(today), past: usual, change: mid(today) - usual, allowed, up: enough && Math.min(...today) - usual > allowed };
  });
  const clearIn = (p: Pattern, least = l.strength) => p.strength >= least && p.lines.filter((v) => v !== null && v >= l.line).length >= 2;
  const seen = (now[0]?.patterns ?? []).map((_, i): Seen => {
    const today = now.map((m) => m.patterns[i]!), before = past.map((m) => m.patterns[i]).filter((p) => p !== undefined);
    const weakest = today.reduce((a, b) => (b.strength < a.strength ? b : a));
    const was = before.length ? mid(before.map((p) => p.strength)) : null;
    return { part: weakest.part, strength: weakest.strength, pastStrength: was, clear: today.every((p) => clearIn(p)), pattern: weakest,
      isNew: was !== null && weakest.strength - was >= l.growth && weakest.strength > Math.max(...before.map((p) => p.strength)) };
  });
  const again = now.length < 2;
  const anyUp = changes.some((c) => c.up), strong = seen.some((s) => s.clear && s.strength >= l.strong), fresh = seen.some((s) => s.clear && s.isNew);
  const once = !again && enough && !anyUp && !fresh && !strong && now.some((m) => levels.some((level, i) => m.level[level] - changes[i]!.past > changes[i]!.allowed) || m.patterns.some((p, i) => clearIn(p) && p.strength - (seen[i]!.pastStrength ?? 0) >= l.growth));
  const bearingUp = changes.some((c) => c.up && (c.level === "middle" || c.level === "high" || c.level === "knock"));
  let grade: Grade;
  if (!enough) grade = strong ? "watch" : "no-past";
  else if (fresh && bearingUp && !again) grade = "look";
  else if (anyUp || fresh || strong) grade = "watch";
  else grade = "fine";
  return { grade, past: past.length, now: now.length, changes, seen, unsettled: once, again: again && (anyUp || fresh || strong) };
}

const order: Grade[] = ["fine", "no-past", "cannot", "watch", "look"];
/** A visit is as bad as its worst step, and it is only fine when every step is. */
export const worst = (grades: Grade[]): Grade => (grades.length ? grades.reduce((a, b) => (order.indexOf(b) > order.indexOf(a) ? b : a)) : "cannot");

/** Where this machine stands among others with the same spindle and routine. 1 is the highest. */
export function place(value: number, others: number[]): { rank: number; of: number } {
  return { rank: 1 + others.filter((o) => o > value).length, of: others.length + 1 };
}
