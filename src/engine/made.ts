import { type Bearing, orders, type Part } from "./bearing.ts";

/** Numbers that look random but are the same every time for the same seed. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Recipe = {
  seed: number; rate: number; seconds: number; rpm: number;
  /** Peak of the once-per-turn shake, m/s2. */
  shaft: number;
  /** Spread of the steady hiss, m/s2. */
  noise: number;
  /** A damaged spot: which part, and how hard each hit is, m/s2. */
  spot?: { bearing: Bearing; part: Part; hit: number };
  /** Where the housing rings when it is hit, Hz. */
  ring?: number;
};

/** A made-up recording of a spindle, from simple physics: a once-per-turn shake, hiss, and a ring each time a damaged spot is passed. */
export function made(r: Recipe): Float32Array {
  const roll = dice(r.seed), n = Math.round(r.rate * r.seconds), x = new Float32Array(n), turns = r.rpm / 60;
  const normal = () => Math.sqrt(-2 * Math.log(roll() + 1e-12)) * Math.cos(2 * Math.PI * roll());
  const phase = roll() * 2 * Math.PI;
  for (let i = 0; i < n; i++) {
    const t = i / r.rate;
    x[i] = r.shaft * Math.sin(2 * Math.PI * turns * t + phase) + 0.3 * r.shaft * Math.sin(4 * Math.PI * turns * t + 1.7 * phase) + r.noise * normal();
  }
  if (r.spot) {
    const { bearing, part, hit } = r.spot, every = 1 / (orders(bearing)[part] * turns), ring = r.ring ?? 4200;
    // The inner ring and the rollers move through the loaded side, so their hits grow and fade.
    const sway = part === "inner" ? turns : part === "roller" ? orders(bearing).cage * turns : 0;
    const long = Math.round(r.rate * 0.004);
    for (let t = roll() * every; t < r.seconds; t += every * (1 + 0.004 * normal())) {
      const size = hit * (sway ? 0.55 + 0.45 * Math.cos(2 * Math.PI * sway * t) : 1) * (1 + 0.1 * normal());
      const start = Math.ceil(t * r.rate);
      for (let i = start; i < Math.min(n, start + long); i++) { const d = i / r.rate - t; x[i]! += size * Math.exp(-d * 1500) * Math.sin(2 * Math.PI * ring * d); }
    }
  }
  return x;
}
