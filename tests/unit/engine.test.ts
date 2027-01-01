import { expect, test } from "vitest";
import { type Bearing, impossible, orders } from "@/engine/bearing";
import { judge, type Setup, why, worst } from "@/engine/call";
import { made, type Recipe } from "@/engine/made";
import { measure } from "@/engine/measure";
import { readRecording, troubles, Unreadable } from "@/engine/read";

// Worked out by hand first, see docs/PAPER-CASES.md.
const bearing: Bearing = { rollers: 10, rollerMm: 9, pitchMm: 40.5, angleDeg: 0 };
const machine = (seed: number, more: Partial<Recipe> = {}) => made({ seed, rate: 25600, seconds: 5, rpm: 6000, shaft: 2, noise: 1, ...more });
const see = (x: Float32Array) => measure(x, 25600, 6000, bearing);
const past = [1, 2, 3, 4].map((s) => see(machine(s)));

test("paper: how often each part of the bearing is hit in one turn", () => {
  const o = orders(bearing);
  expect(o.outer).toBeCloseTo(3.8889, 3); expect(o.inner).toBeCloseTo(6.1111, 3); expect(o.roller).toBeCloseTo(4.2778, 3); expect(o.cage).toBeCloseTo(0.3889, 3);
  expect(o.outer + o.inner).toBeCloseTo(10, 9);
});
test("paper: a pure 100 Hz shake of 3 m/s2 is 3.376 mm/s and 2.121 m/s2", () => {
  const m = measure(Float64Array.from({ length: 25600 * 4 }, (_, i) => 3 * Math.sin((2 * Math.PI * 100 * i) / 25600)), 25600, 6000, null);
  expect(m.velocity).toBeCloseTo(3.376, 2); expect(m.acceleration).toBeCloseTo(2.121, 2); expect(m.rpmFound).toBeNull();
});
test("sizes that can't be true are refused", () => {
  expect(impossible(bearing)).toBeUndefined();
  expect(impossible({ ...bearing, rollerMm: 25 })).toMatch(/too large/);
  expect(impossible({ ...bearing, rollers: 16 })).toMatch(/don't fit/);
  expect(impossible({ ...bearing, rollers: 4 })).toMatch(/empty/);
  expect(impossible({ ...bearing, rollers: 9.5 })).toMatch(/whole number/);
});
test("a steady machine is fine, and says how many captures that rests on", () => {
  const c = judge([see(machine(20)), see(machine(21))], past);
  expect(c.grade).toBe("fine"); expect(c.past).toBe(4);
});
test.each(["outer", "inner", "roller", "cage"] as const)("a damaged spot on the %s is found, in two recordings", (part) => {
  const spot = { bearing, part, hit: 8 };
  const c = judge([see(machine(30, { spot })), see(machine(31, { spot }))], past);
  expect(c.grade).toBe("look");
  expect(c.seen.filter((s) => s.clear).sort((a, b) => b.strength - a.strength)[0]!.part).toBe(part);
});
test("one recording alone never says look inside soon", () => {
  const c = judge([see(machine(30, { spot: { bearing, part: "outer", hit: 8 } }))], past);
  expect(c.grade).toBe("watch"); expect(c.again).toBe(true);
});
test("something in one of two recordings is not a call, and is said", () => {
  const c = judge([see(machine(30, { noise: 4 })), see(machine(31))], past);
  expect(c.grade).toBe("fine"); expect(c.unsettled).toBe(true);
});
test("a rise with no bearing pattern is never fine", () => {
  const c = judge([see(machine(30, { noise: 4 })), see(machine(31, { noise: 4 }))], past);
  expect(c.grade).toBe("watch"); expect(c.seen.some((s) => s.clear)).toBe(false);
});
test("a bad machine on its first day is shown, and a quiet one is not called fine", () => {
  const spot = { bearing, part: "outer" as const, hit: 8 };
  expect(judge([see(machine(30, { spot })), see(machine(31, { spot }))], []).grade).toBe("watch");
  expect(judge([see(machine(20)), see(machine(21))], past.slice(0, 2)).grade).toBe("no-past");
});
test("another speed, sensor, place or direction can't be compared", () => {
  const a: Setup = { rpm: 6000, sensor: "A", position: "nose", direction: "across", rate: 25600 };
  expect(why(a, { ...a, rpm: 6100 })).toEqual([]);
  expect(why(a, { ...a, rpm: 6130 })).toHaveLength(1);
  expect(why(a, { rpm: 8000, sensor: "B", position: "rear", direction: "along", rate: 51200 })).toHaveLength(5);
});
test("a visit is only fine when every step is", () => {
  expect(worst(["fine", "fine"])).toBe("fine"); expect(worst(["fine", "cannot"])).toBe("cannot");
  expect(worst(["watch", "cannot", "fine"])).toBe("watch"); expect(worst([])).toBe("cannot");
});

const enc = (s: string) => new TextEncoder().encode(s);
test("CSV with a time column, a unit and a heading", () => {
  const t = readRecording(enc("Recorder X\nTime (ms),X (g),Y (m/s2)\n" + Array.from({ length: 50 }, (_, i) => `${i * 0.05},${i % 3},${i % 5}`).join("\n")));
  expect(t.rate).toBe(20000); expect(t.time).toBe(0); expect(t.units).toEqual([null, "g", "m/s2"]); expect(t.samples).toBe(50);
});
test("CSV with decimal commas, and a row that is broken", () => {
  const t = readRecording(enc("Zeit;a\n" + Array.from({ length: 50 }, (_, i) => (i === 20 ? "0,002;" : `0,${String(i).padStart(4, "0")};${i % 2 ? "-1,5" : "1,5"}`)).join("\n")));
  expect(t.data[1]![0]).toBe(1.5); expect(t.rate).toBe(10000); expect(t.spoiled).toBeGreaterThan(0);
});
test("one column with no rate asks for the rate, and a row number is not a time", () => {
  expect(readRecording(enc(Array.from({ length: 40 }, (_, i) => String(Math.sin(i))).join("\n"))).rate).toBeNull();
  expect(readRecording(enc("n,a\n" + Array.from({ length: 40 }, (_, i) => `${i},${i % 7}`).join("\n"))).rate).toBeNull();
});
test("words are not a recording", () => { expect(() => readRecording(enc("hello\nthere\n"))).toThrow(Unreadable); });
test("WAV in 16, 24 and 32 bits", () => {
  for (const [format, bits] of [[1, 16], [1, 24], [3, 32]] as const) {
    const wide = bits / 8, b = new Uint8Array(44 + 4 * wide), v = new DataView(b.buffer);
    b.set(enc("RIFF"), 0); b.set(enc("WAVEfmt "), 8); v.setUint32(16, 16, true); v.setUint16(20, format, true); v.setUint16(22, 1, true); v.setUint32(24, 48000, true); v.setUint16(32, wide, true); v.setUint16(34, bits, true); b.set(enc("data"), 36); v.setUint32(40, 4 * wide, true);
    [0.5, -0.5, 0.25, 0].forEach((x, i) => { const p = 44 + i * wide; if (format === 3) v.setFloat32(p, x, true); else if (bits === 16) v.setInt16(p, x * 32768, true); else { const n = x * 8388608; b[p] = n & 255; b[p + 1] = (n >> 8) & 255; b[p + 2] = (n >> 16) & 255; } });
    const t = readRecording(b);
    expect(t.rate).toBe(48000); expect([...t.data[0]!]).toEqual([0.5, -0.5, 0.25, 0]);
  }
});
test("clipped, short, slow and dead recordings are refused", () => {
  const good = Float64Array.from(machine(1));
  expect(troubles(good, 25600, 6000)).toEqual([]);
  expect(troubles(good.map((v) => Math.max(-2, Math.min(2, v))), 25600, 6000)[0]!.words).toMatch(/cut off/);
  expect(troubles(good.slice(0, 25600 * 2), 25600, 6000)[0]!.words).toMatch(/2.0 seconds/);
  expect(troubles(good, 25600, 300)[0]!.words).toMatch(/40 turns/);
  expect(troubles(good, 3200, 6000)[0]!.words).toMatch(/3,200 samples/);
  expect(troubles(new Float64Array(200000), 25600, 6000)[0]!.words).toMatch(/flat line/);
  const hole = good.slice(); hole.fill(0.1, 50000, 53000);
  expect(troubles(hole, 25600, 6000)[0]!.words).toMatch(/dropped out/);
});
