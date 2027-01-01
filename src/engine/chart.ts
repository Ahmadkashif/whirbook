import { bandsFor } from "./measure.ts";
import { envelope, spectrum } from "./fft.ts";

/** What is drawn for one recording: how much each band is knocked, by how often it comes back per turn of the shaft. */
export type Chart = { /** Turns between two points. */ step: number; bands: { band: [number, number]; db: number[] }[] };
export const TURNS = 24, POINTS = 480;

/** Whole decibels over the usual height around it. The tallest value is kept when points are put together, so thin lines stay. */
export function chart(x: ArrayLike<number>, rate: number, turns: number): Chart {
  return { step: TURNS / POINTS, bands: bandsFor(rate).map(([a, b]) => {
    const e = envelope(x, rate, a, b, Math.min(rate, turns * TURNS * 2.2)), s = spectrum(e.y, e.rate, turns / 25);
    const db = Array.from({ length: POINTS }, (_, i) => {
      const lo = Math.max(1, Math.floor((i * TURNS * turns) / POINTS / s.step)), hi = Math.max(lo + 1, Math.floor(((i + 1) * TURNS * turns) / POINTS / s.step));
      let top = 0;
      for (let k = lo; k < hi && k < s.power.length; k++) top = Math.max(top, s.power[k]!);
      return top;
    });
    const over = db.map((v, i) => {
      const near = db.slice(Math.max(0, i - 12), i + 13).filter((n) => n > 0).sort((p, q) => p - q), usual = near[near.length >> 1] ?? 0;
      return v > 0 && usual > 0 ? Math.max(0, Math.round(10 * Math.log10(v / usual))) : 0;
    });
    // The lines beside zero turns are the slow drift of the level, not something that comes back.
    return { band: [a, b] as [number, number], db: over.map((v, i) => (i < 4 ? 0 : v)) };
  }) };
}
