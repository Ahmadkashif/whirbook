// The untouched test. Usage: node bench/saarland.ts list|fetch|score <folder with info.csv>
// Data: Schnur et al., Saarland University, https://doi.org/10.5281/zenodo.15376390, CC BY 4.0. Not kept in this repository.
// Only the first 20 seconds of each file are read from the big archive, one file at a time, with a pause between them.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInflateRaw } from "node:zlib";
import type { Bearing } from "../src/engine/bearing.ts";
import { type Call, judge, limits } from "../src/engine/call.ts";
import { type Measures, measure } from "../src/engine/measure.ts";

const URL_ = "https://zenodo.org/records/15376390/files/Data.zip?download=1";
const agent = { "user-agent": "Mozilla/5.0 (compatible; data-reader)" };
const RATE = 20_000, SECONDS = 20, AXES = ["Mod1/ai0", "Mod1/ai1", "Mod1/ai2"];
// NU206-E-XL-TVP2: 13 rollers of 9 mm between raceways of 37.5 and 55.5 mm. Gives 5.242 and 7.758, as printed in the data paper (5.24).
const BEARING: Bearing = { rollers: 13, rollerMm: 9, pitchMm: 46.5, angleDeg: 0 };

export type Row = Record<"Filename" | "Date" | "Bearing" | "DamageState" | "Run" | "Position" | "ForceLevel" | "SpeedTarget" | "SpeedRPM" | "SensorMounting" | "CouplingMounting", string>;
export function index(folder: string): Row[] {
  const [head, ...lines] = readFileSync(join(folder, "info.csv"), "utf8").trim().split(/\r?\n/);
  const names = head!.split(",");
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [names[i], v])) as Row)
    .filter((r) => ["706", "969"].includes(r.SpeedTarget) && ["0", "2"].includes(r.ForceLevel));
}

type Entry = { name: string; at: number; size: number };
/** File names and places from the archive's own directory. Reads no signal. */
export function directory(bytes: Uint8Array): Entry[] {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), out: Entry[] = [];
  let p = 0;
  while (p + 46 <= bytes.length && v.getUint32(p, true) === 0x02014b50) {
    let size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), at = v.getUint32(p + 42, true);
    const n = v.getUint16(p + 28, true), x = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + n));
    for (let q = p + 46 + n; q < p + 46 + n + x; ) {
      const id = v.getUint16(q, true), len = v.getUint16(q + 2, true);
      if (id === 1) {
        let k = q + 4;
        const next = () => { const r = Number(v.getBigUint64(k, true)); k += 8; return r; };
        if (full === 0xffffffff) full = next();
        if (size === 0xffffffff) size = next();
        if (at === 0xffffffff) at = next();
      }
      q += 4 + len;
    }
    out.push({ name, at, size });
    p += 46 + n + x + c;
  }
  return out;
}

const range = async (from: number, to: number, signal?: AbortSignal) => {
  const r = await fetch(URL_, { headers: { ...agent, range: `bytes=${from}-${to}` }, signal: signal ?? null });
  if (r.status !== 206) throw new Error(`The site answered ${r.status}. Stopping.`);
  return r;
};

/** Unpacks one file from a stream until there are enough rows, then stops. */
export async function firstRows(chunks: AsyncIterable<Uint8Array>, rows: number): Promise<{ head: string; data: Float32Array[] }> {
  const inflate = createInflateRaw();
  let skip = -1, before = new Uint8Array(0), done = false;
  const pump = (async () => {
    for await (let c of chunks) {
      if (done) break;
      if (skip < 0) {
        const all = new Uint8Array(before.length + c.length); all.set(before); all.set(c, before.length); before = all;
        if (all.length < 30) continue;
        const v = new DataView(all.buffer);
        if (v.getUint32(0, true) !== 0x04034b50) throw new Error("Not the start of a file in the archive.");
        if (v.getUint16(8, true) !== 8) throw new Error("Packed in a way this script doesn't read.");
        const start = 30 + v.getUint16(26, true) + v.getUint16(28, true);
        if (all.length < start) continue;
        skip = start; c = all.subarray(start);
      }
      if (!inflate.write(c)) await new Promise((ok) => { inflate.once("drain", ok); inflate.once("close", ok); });
    }
    inflate.end();
  })().catch((e) => inflate.destroy(e));
  let text = "", head = "", cols: number[] = [], n = 0;
  const data = AXES.map(() => new Float32Array(rows));
  for await (const part of inflate) {
    const lines = (text + (part as Buffer).toString("latin1")).split("\n");
    text = lines.pop()!;
    for (const line of lines) {
      if (!head) {
        head = line.trim();
        const names = head.split(",").map((s) => s.replace(/"/g, "").trim());
        cols = AXES.map((a) => names.indexOf(a));
        if (cols.includes(-1)) throw new Error(`Unknown columns: ${head}`);
        continue;
      }
      const f = line.split(",");
      cols.forEach((c, i) => { data[i]![n] = Number(f[c]); });
      if (++n === rows) break;
    }
    if (n === rows) break;
  }
  done = true; inflate.destroy(); await pump;
  if (n < rows) throw new Error(`Only ${n} rows.`);
  return { head, data };
}

async function list(folder: string) {
  const h = await fetch(URL_, { headers: { ...agent, range: "bytes=-65557" } });
  if (h.status !== 206) throw new Error(`The site answered ${h.status}. Stopping.`);
  const total = Number(h.headers.get("content-range")!.split("/")[1]);
  const end = new Uint8Array(await h.arrayBuffer()), v = new DataView(end.buffer);
  let e = end.length - 22;
  while (v.getUint32(e, true) !== 0x06054b50) e--;
  let size = v.getUint32(e + 12, true), at = v.getUint32(e + 16, true);
  if (at === 0xffffffff || size === 0xffffffff) {
    const q = Number(v.getBigUint64(e - 20 + 8, true)) - (total - end.length);
    size = Number(v.getBigUint64(q + 40, true)); at = Number(v.getBigUint64(q + 48, true));
  }
  await new Promise((ok) => setTimeout(ok, 10_000));
  const all = directory(new Uint8Array(await (await range(at, at + size - 1)).arrayBuffer()));
  const want = index(folder).map((r) => {
    const hit = all.find((a) => a.name.replaceAll("\\", "/").endsWith(`/${r.Filename}`));
    if (!hit) throw new Error(`Not in the archive: ${r.Filename}`);
    return { file: r.Filename, at: hit.at, size: hit.size };
  });
  writeFileSync("bench/saarland-files.json", `${JSON.stringify(want, null, 0).replaceAll("},", "},\n")}\n`);
  console.log(`${all.length} entries in the archive, ${want.length} files on the list.`);
}

async function get(folder: string) {
  const out = join(folder, "first20s"); mkdirSync(out, { recursive: true });
  const files = JSON.parse(readFileSync("bench/saarland-files.json", "utf8")) as { file: string; at: number; size: number }[];
  let k = 0;
  for (const f of files) {
    k++;
    const to = join(out, f.file.replace(".csv", ".f32"));
    if (existsSync(to)) continue;
    const stop = new AbortController();
    const r = await range(f.at, f.at + f.size + 2000, stop.signal);
    const { head, data } = await firstRows(r.body as unknown as AsyncIterable<Uint8Array>, RATE * SECONDS);
    stop.abort();
    writeFileSync(to, Buffer.concat(data.map((d) => Buffer.from(d.buffer))));
    if (k === 1 || k % 20 === 0) console.log(k, f.file, head);
    await new Promise((ok) => setTimeout(ok, 10_000));
  }
  console.log("All files read.");
}

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1]! : (s[n / 2 - 1]! + s[n / 2]!) / 2; };
const rank = { fine: 0, "no-past": 1, cannot: 1, watch: 2, look: 3 };

function score(folder: string) {
  const rows = index(folder), kept = new Map<string, Measures>();
  const name = (r: Row, axis: number, part: number) => `${r.Filename}|${axis}|${part}`;
  const store = join(folder, "measures.json");
  if (existsSync(store)) for (const [k, m] of JSON.parse(readFileSync(store, "utf8"))) kept.set(k, m);
  else {
    for (const r of rows) {
      const raw = readFileSync(join(folder, "first20s", r.Filename.replace(".csv", ".f32"))), all = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
      for (let axis = 0; axis < 3; axis++) for (let part = 0; part < 2; part++) {
        const from = axis * RATE * SECONDS + part * RATE * 10;
        kept.set(name(r, axis, part), measure(all.subarray(from, from + RATE * 10), RATE, Number(r.SpeedRPM), BEARING));
      }
    }
    writeFileSync(store, JSON.stringify([...kept]));
  }
  const lines: string[] = [];
  const say = (s = "") => { lines.push(s); console.log(s); };
  const of = (n: number, d: number) => `${n} of ${d}`;
  const day = (r: Row) => r.Date.slice(0, 11);

  type Result = { bearing: string; damaged: boolean; grade: Call["grade"]; first: Call["grade"]; fixed: boolean; fixedG: boolean; doubled: boolean; otherDay: boolean; pastSize: number; up: string[]; part: string | null; odd: boolean };
  function run(axis: number, force: string, scheme: "same housing" | "mixed housings"): Result[] {
    const out: Result[] = [];
    for (const bearing of ["10", "20", "30"]) for (const damaged of [false, true]) for (const runNo of ["1", "2", "3"]) for (const housing of ["1", "2", "3", "4"]) {
      if (scheme === "mixed housings" && !damaged && runNo === "1") continue;
      const steps = ["706", "969"].map((speed) => {
        const mine = rows.filter((r) => r.Bearing === bearing && r.ForceLevel === force && r.SpeedTarget === speed);
        const now = mine.find((r) => (r.DamageState === "1") === damaged && r.Run === runNo && r.Position === housing)!;
        const past = mine.filter((r) => r.DamageState === "0" && (scheme === "same housing" ? r.Position === housing && (damaged || r.Run !== runNo) : r.Run === "1"));
        const today = [0, 1].map((p) => kept.get(name(now, axis, p))!), before = past.map((r) => kept.get(name(r, axis, 0))!);
        const least = scheme === "same housing" ? { ...limits, past: 2 } : limits;
        return { now, past, call: judge(today, before, least), first: judge(today, [], limits), fixed: today.every((m) => m.velocity > 1.8), fixedG: today.every((m) => m.velocity * 9.80665 > 1.8), doubled: today.every((m) => m.acceleration > 2 * median(before.map((b) => b.acceleration))) };
      });
      const top = (g: Call["grade"][]) => g.reduce((a, b) => (rank[b] > rank[a] ? b : a));
      const call = steps.map((s) => s.call);
      const parts = call.flatMap((c) => c.seen.filter((s) => s.clear)).sort((a, b) => b.strength - a.strength);
      out.push({ bearing, damaged, grade: top(call.map((c) => c.grade)), first: top(steps.map((s) => s.first.grade)), fixed: steps.some((s) => s.fixed), fixedG: steps.some((s) => s.fixedG), doubled: steps.some((s) => s.doubled),
        otherDay: steps[0]!.past.every((p) => day(p) !== day(steps[0]!.now)), pastSize: steps[0]!.past.length, up: call.flatMap((c) => c.changes.filter((x) => x.up).map((x) => x.level)), part: parts[0]?.part ?? null, odd: [steps[0]!.now, ...steps[0]!.past].some((r) => r.SensorMounting === "1") });
    }
    return out;
  }
  const alarm = (g: Call["grade"]) => rank[g] >= 2;
  for (const scheme of ["same housing", "mixed housings"] as const) for (const axis of scheme === "same housing" ? [2, 0, 1] : [2]) for (const force of ["2", "0"]) {
    const r = run(axis, force, scheme), good = r.filter((x) => !x.damaged), bad = r.filter((x) => x.damaged);
    say(`\n## Past from the ${scheme}, sensor direction ${"XYZ"[axis]}${axis === 2 && scheme === "same housing" ? " (chosen beforehand)" : ""}, ${force === "2" ? "with outside load" : "no outside load"}\n`);
    say("| Bearing | Good mountings called Watch or Look (false alarms) | Damaged called Look | Damaged called Watch | Damaged called Fine | Fixed limit, if the files are in m/s2: false / found | Fixed limit, if in g: false / found | Doubled level: false / found |");
    say("| --- | --- | --- | --- | --- | --- | --- | --- |");
    for (const b of ["10", "20", "30"]) {
      const g = good.filter((x) => x.bearing === b), d = bad.filter((x) => x.bearing === b), n = (a: Result[], f: (x: Result) => boolean) => of(a.filter(f).length, a.length);
      say(`| ${b} | ${n(g, (x) => alarm(x.grade))} (Look: ${g.filter((x) => x.grade === "look").length}) | ${n(d, (x) => x.grade === "look")} | ${n(d, (x) => x.grade === "watch")} | ${n(d, (x) => x.grade === "fine")} | ${n(g, (x) => x.fixed)} / ${n(d, (x) => x.fixed)} | ${n(g, (x) => x.fixedG)} / ${n(d, (x) => x.fixedG)} | ${n(g, (x) => x.doubled)} / ${n(d, (x) => x.doubled)} |`);
    }
    const other = good.filter((x) => x.otherDay), same = good.filter((x) => !x.otherDay);
    say(`\nGood mountings judged only against another day: ${of(other.filter((x) => alarm(x.grade)).length, other.length)} false alarms. With the same day in the past: ${of(same.filter((x) => alarm(x.grade)).length, same.length)}.`);
    say(`First day, with no past at all: a strong pattern shown in ${of(good.filter((x) => x.first === "watch").length, good.length)} good and ${of(bad.filter((x) => x.first === "watch").length, bad.length)} damaged mountings.`);
    const count = (a: Result[]) => { const c: Record<string, number> = {}; for (const x of a) for (const u of new Set(x.up)) c[u] = (c[u] ?? 0) + 1; return Object.entries(c).map(([k, v]) => `${k} ${v}`).join(", ") || "none"; };
    say(`Levels that were up: good ${count(good)}; damaged ${count(bad)}.`);
    say(`Strongest clear pattern on the damaged mountings (the damage is on the inner ring): ${["inner", "outer", "roller", "cage", null].map((p) => `${p ?? "none"} ${bad.filter((x) => x.part === p).length}`).join(", ")}. On the good ones: ${["inner", "outer", "roller", "cage", null].map((p) => `${p ?? "none"} ${good.filter((x) => x.part === p).length}`).join(", ")}.`);
  }
  writeFileSync("bench/saarland-results.md", `# Saarland: scored once\n\nThree bearings only. A row with 12 mountings is still one bearing.\n${lines.join("\n")}\n`);
}

export const checksum = (files: string[]) => files.map((f) => `${createHash("sha256").update(readFileSync(f)).digest("hex")}  ${f}`).join("\n");
if (import.meta.main) {
  const [, , what, folder] = process.argv;
  if (what === "list") await list(folder!);
  else if (what === "fetch") await get(folder!);
  else if (what === "score") score(folder!);
  else if (what === "sums") console.log(checksum(["src/engine/fft.ts", "src/engine/bearing.ts", "src/engine/measure.ts", "src/engine/call.ts", "bench/saarland.ts", "bench/saarland-files.json"]));
}
