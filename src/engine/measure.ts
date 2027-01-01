import { type Bearing, orders, type Part, parts } from "./bearing.ts";
import { between, envelope, type Spectrum, spectrum } from "./fft.ts";

/** Change this when the sums change. Captures are measured again before they are compared. */
export const ENGINE = 1;

export type Pattern = {
  part: Part;
  /** Expected hits per second. */
  hz: number;
  /** Hits per second where the lines were found, after slip. */
  foundHz: number;
  /** Height of the first four lines over the noise beside them, in decibels. Null: hidden by a line of the shaft, or out of range. */
  lines: (number | null)[];
  /** Average height of the lines, from zero. */
  strength: number;
  band: [number, number];
};
export type Measures = {
  /** Levels in decibels, so a doubling is 6. */
  level: { slow: number; middle: number; high: number; shaft: number; knock: number };
  /** The same as an engineer reads them. */
  velocity: number; // mm/s rms, 10 to 1,000 Hz
  acceleration: number; // m/s2 rms, 10 Hz and up
  /** Turns per minute found in the recording, if a clear line was there. */
  rpmFound: number | null;
  patterns: Pattern[];
};

const db = (meanSquare: number) => 10 * Math.log10(Math.max(meanSquare, 1e-14));
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1]! : 0; };

/** Height of the tallest bin close to f over the usual bin around it, in decibels. */
function height(s: Spectrum, f: number, reach: number): number {
  const at = f / s.step, k = Math.round(at);
  if (k < 2 || k + 2 >= s.power.length) return NaN;
  const top = Math.max(s.power[k - 1]!, s.power[k]!, s.power[k + 1]!);
  const w = Math.max(8, Math.round(reach / s.step));
  const around: number[] = [];
  for (let i = Math.max(1, k - w); i <= Math.min(s.power.length - 1, k + w); i++) if (Math.abs(i - k) > 2) around.push(s.power[i]!);
  return 10 * Math.log10(top / Math.max(median(around), 1e-30));
}

/**
 * The turning speed whose first six lines stand out best, within 5% of the speed that was typed.
 * It only counts when no other speed comes close.
 */
function findTurns(s: Spectrum, typed: number): number | null {
  const known = new Map<number, number>();
  const tall = (f: number) => {
    const k = Math.round(f / s.step);
    let v = known.get(k);
    if (v === undefined) { v = height(s, k * s.step, typed * 0.3); v = Number.isNaN(v) ? 0 : Math.min(30, Math.max(0, v)); known.set(k, v); }
    return v;
  };
  const tries: { f: number; sum: number }[] = [];
  for (let f = typed * 0.95; f <= typed * 1.0501; f += typed * 0.0005) {
    let sum = 0;
    for (let h = 1; h <= 6; h++) sum += tall(f * h);
    tries.push({ f, sum });
  }
  const best = tries.reduce((a, b) => (b.sum > a.sum ? b : a));
  const next = Math.max(...tries.filter((t) => Math.abs(t.f / best.f - 1) > 0.012).map((t) => t.sum));
  if (best.sum < 40 || best.sum < 1.5 * next) return null;
  // Settle on the middle of the highest clear line.
  let exact = best.f;
  for (let h = 1; h <= 6; h++) {
    if (tall(best.f * h) < 10) continue;
    let k = Math.round((best.f * h) / s.step), sum = 0, middle = 0;
    for (const j of [k - 1, k + 1]) if (s.power[j]! > s.power[k]!) k = j;
    for (let j = k - 1; j <= k + 1; j++) { sum += s.power[j]!; middle += s.power[j]! * j; }
    exact = ((middle / sum) * s.step) / h;
  }
  return exact;
}

export const bandsFor = (rate: number): [number, number][] => {
  const top = Math.min(20_000, rate * 0.42);
  return ([[1000, 2500], [2500, 5000], [5000, 10_000], [10_000, 20_000]] as [number, number][]).filter(([a]) => a * 1.4 < top).map(([a, b]) => [a, Math.min(b, top)]);
};

/** x is acceleration in m/s2. */
export function measure(x: ArrayLike<number>, rate: number, rpm: number, bearing: Bearing | null): Measures {
  const typed = rpm / 60;
  const s = spectrum(x, rate, 1);
  const top = rate * 0.45;
  const middleTop = Math.min(5000, top);
  let v = 0;
  for (let k = Math.ceil(10 / s.step); k * s.step <= 1000 && k < s.power.length; k++) v += s.power[k]! / (2 * Math.PI * k * s.step) ** 2;

  const fine = spectrum(x, rate, Math.min(1, typed / 50));
  const found = findTurns(fine, typed);
  const turns = found ?? typed;
  const width = Math.max(turns * 0.03, fine.step * 2);

  const bands = bandsFor(rate);
  const shapes = bands.map(([a, b]) => ({ band: [a, b] as [number, number], ...envelope(x, rate, a, b, Math.min(rate, turns * 60)) }));
  // How spiky each band above 1,000 Hz is: steady noise gives 0, knocks give more. Taken over pieces of ten turns and the
  // middle one kept, so that one bang on the machine doesn't count as knocking.
  const knock = Math.max(...shapes.map(({ y, rate }) => {
    const piece = Math.max(200, Math.round((rate / turns) * 10)), each: number[] = [];
    for (let i = 0; i + piece <= y.length; i += piece) {
      let two = 0, four = 0;
      for (let j = i; j < i + piece; j++) { two += y[j]! ** 2; four += y[j]! ** 4; }
      each.push(four / piece / (two / piece) ** 2 / 2 || 1);
    }
    return 10 * Math.log10(Math.max(median(each), 1e-6));
  }));

  let patterns: Pattern[] = [];
  if (bearing) {
    const o = orders(bearing);
    const spectra = shapes.map((e) => ({ band: e.band, s: spectrum(e.y, e.rate, turns / 25) }));
    patterns = parts.map((part) => spectra.map(({ band, s }) => pattern(s, part, o[part], turns, band)).reduce((a, b) => (b.strength > a.strength ? b : a)));
  }
  return {
    level: {
      slow: 10 * Math.log10(Math.max(v, 1e-20)) + 60,
      middle: db(between(s, 1000, middleTop)),
      high: db(between(s, middleTop, top)),
      shaft: db(between(fine, turns - width, turns + width)),
      knock,
    },
    velocity: Math.sqrt(v) * 1000,
    acceleration: Math.sqrt(between(s, 10, top)),
    rpmFound: found === null ? null : found * 60,
    patterns,
  };
}

/** Balls slide a little as they roll, so the lines may sit up to 2% off, all by the same share. */
function pattern(s: Spectrum, part: Part, order: number, turns: number, band: [number, number]): Pattern {
  const reach = turns * 0.45;
  let best: Pattern = { part, hz: order * turns, foundHz: order * turns, lines: [null, null, null, null], strength: 0, band };
  for (let slip = -0.02; slip <= 0.0201; slip += 0.002) {
    const f = order * turns * (1 + slip);
    const lines = [1, 2, 3, 4].map((h) => {
      const turn = (f * h) / turns;
      // Too close to a line of the shaft itself to tell them apart.
      if (Math.abs(turn - Math.round(turn)) < 0.06 && Math.round(turn) >= 1) return null;
      const v = height(s, f * h, reach);
      return Number.isNaN(v) ? null : v;
    });
    const seen = lines.filter((v): v is number => v !== null);
    if (seen.length < 2) continue;
    const strength = seen.reduce((a, v) => a + Math.min(Math.max(v, 0), 20), 0) / seen.length;
    if (strength > best.strength) best = { ...best, foundHz: f, lines, strength };
  }
  return best;
}
