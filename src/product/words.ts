import type { Change, Level, Seen } from "../engine/call.ts";
import { DIRECTIONS, type Made, PARTS, PLACES, type SensorRow, type Step, type StepCall } from "./types.ts";

export const many = (n: number, one: string, more = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;
const noon = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00Z`);
export const longDay = (d: string) => noon(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
export const shortDay = (d: string) => noon(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
/** The day of a moment in a time zone, in words. */
export const dayThere = (zone: string, at: string) => new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: zone });
export const clock = (zone: string, at: string) => new Date(at).toLocaleString("en-US", { timeZone: zone, year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
export const addDays = (d: string, n: number) => new Date(noon(d).getTime() + n * 86_400_000).toISOString().slice(0, 10);
export const daysFrom = (a: string, b: string) => Math.round((noon(b).getTime() - noon(a).getTime()) / 86_400_000);
export const list = (a: string[]) => (a.length < 2 ? (a[0] ?? "") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
export const db = (n: number) => `${n < 0 ? "\u2212" : ""}${Math.abs(n).toFixed(1)} dB`;
/** 6 dB is a doubling. */
export const times = (n: number) => { const t = 10 ** (Math.abs(n) / 20); return t < 1.05 ? "the same" : `${t.toFixed(1)} times ${n < 0 ? "lower" : "higher"}`; };
export const sensorLabel = (s: Pick<SensorRow, "name" | "mount">) => (s.mount ? `${s.name}, ${s.mount}` : s.name);
export const spotOf = (s: Step | Made) => `${PLACES[s.place]}${s.spot ? `, ${s.spot}` : ""}`;
export const stepName = (s: Step) => `${s.rpm.toLocaleString("en-US")} rpm, ${PLACES[s.place]}`;
export const stepLong = (s: Step) => `${s.rpm.toLocaleString("en-US")} rpm. Sensor at the ${spotOf(s)}, pointing ${DIRECTIONS[s.direction]}. At least ${s.seconds} seconds.`;

export const LEVELS: Record<Level, { name: string; hint: string }> = {
  slow: { name: "Slow shaking", hint: "10 to 1,000 Hz, as speed" },
  shaft: { name: "Once each turn", hint: "balance, bent or loose" },
  middle: { name: "1 to 5 kHz", hint: "as acceleration" },
  high: { name: "Above 5 kHz", hint: "where bearing wear often shows first" },
  knock: { name: "Knocking", hint: "how spiky the sound is" },
};
const plainLevel: Record<Level, string> = { slow: "Slow shaking", shaft: "The shake that comes once each turn", middle: "Sound from 1 to 5 kHz", high: "Sound above 5 kHz", knock: "Knocking" };
export const changeWords = (c: Change) => `${plainLevel[c.level]} is ${db(c.change)} over this spindle's usual${c.level === "knock" ? "" : `, ${times(c.change)}`}. Up to ${db(c.allowed)} can be chance.`;
export const bandWords = ([a, b]: [number, number]) => `${(a / 1000).toLocaleString("en-US")} to ${(b / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} kHz`;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
export function seenWords(s: Seen): string {
  const what = `A pattern stands clear at ${s.pattern.foundHz.toFixed(1)} hits a second, where a damaged ${PARTS[s.part]} would show`;
  return s.isNew ? `${what}. It wasn't in the good past.` : s.pastStrength === null ? `${what}. There is no past to say how long it has been there.` : `${what}. The good past has it too, at ${db(s.pastStrength)} against ${db(s.strength)} now.`;
}
/** The evidence for one step, most important first. */
export function evidence(s: StepCall): string[] {
  if (!s.call) return ["Nothing was recorded at this step."];
  const out = [...s.call.seen.filter((x) => x.clear).sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.strength - a.strength).slice(0, 2).map(seenWords), ...s.call.changes.filter((c) => c.up).map(changeWords)];
  if (s.call.again) out.push("There is only one recording at this step. Take a second one before you act on it.");
  if (s.call.unsettled) out.push("Something was up in one recording but not in the other. Record this step again.");
  if (s.apart.n) out.push(`${cap(many(s.apart.n, "good recording"))} can't be compared with this one. ${s.apart.why.join(" ")}`);
  if (s.grade === "no-past") out.push(s.call.past ? `Only ${many(s.call.past, "good recording")} to compare with. It takes three before we say "Fine".` : "This is the first recording of this spindle with this setup.");
  if (!s.sized) out.push("The sizes of this bearing aren't filled in, so only levels are compared. A bearing pattern can't be seen without them.");
  if (!out.length) out.push("No level rose past what is usual for this spindle, and no new bearing pattern stands clear.");
  return out;
}
export const restsOn = (s: StepCall) => {
  const days = [...new Set(s.pastDays)];
  if (!days.length) return s.apart.n ? "So nothing from its past was used here." : "No good recordings to compare with yet.";
  return `Compared with ${many(s.pastDays.length, "good recording")} of this spindle, from ${list(days.map(shortDay))}.${s.pastDays.length > 1 && days.length === 1 ? " All of them are from one day, so day-to-day change isn't in them." : ""}`;
};
export const amongWords = (s: StepCall): string | null => {
  if (!s.among) return null;
  const nth = ({ rank, of }: { rank: number; of: number }) => (rank === 1 ? `the highest of ${of}` : rank === of ? `the lowest of ${of}` : `number ${rank} of ${of} from the top`);
  return `Among your machines with this spindle, slow shaking is ${nth(s.among.speed)} and sound above 5 kHz is ${nth(s.among.high)}. This doesn't change the call.`;
};
const cell = (c: string | number | null) => {
  const s = c === null ? "" : typeof c === "number" ? String(c) : c.replace(/^(?=[=+\-@\t\r])/, "'");
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export const csv = (rows: (string | number | null)[][]) => `\ufeff${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
