/** Fast Fourier transform for lengths that are a power of two. In place: re and im are overwritten. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  if (n & (n - 1) || n !== im.length) throw new Error("Length must be a power of two");
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const a = re[i]!, b = im[i]!;
      re[i] = re[j]!; im[i] = im[j]!; re[j] = a; im[j] = b;
    }
  }
  const { cos, sin } = table(n);
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = n / len;
    for (let start = 0; start < n; start += len) {
      for (let k = 0, t = 0; k < half; k++, t += step) {
        const i = start + k, j = i + half;
        const wr = cos[t]!, wi = -sin[t]!;
        const xr = re[j]! * wr - im[j]! * wi, xi = re[j]! * wi + im[j]! * wr;
        re[j] = re[i]! - xr; im[j] = im[i]! - xi;
        re[i] = re[i]! + xr; im[i] = im[i]! + xi;
      }
    }
  }
}

const tables = new Map<number, { cos: Float64Array; sin: Float64Array }>();
function table(n: number) {
  let t = tables.get(n);
  if (!t) {
    t = { cos: new Float64Array(n / 2), sin: new Float64Array(n / 2) };
    for (let i = 0; i < n / 2; i++) { t.cos[i] = Math.cos((2 * Math.PI * i) / n); t.sin[i] = Math.sin((2 * Math.PI * i) / n); }
    tables.set(n, t);
  }
  return t;
}

export const powerOfTwo = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(2, n)));

/** A spectrum: `power[k]` is the mean square in the bin at k * step hertz, so the sum over a range is that range's mean square. */
export type Spectrum = { step: number; power: Float64Array };

/** Average spectrum of overlapping Hann-windowed pieces, about `resolution` hertz per bin or finer. */
export function spectrum(x: ArrayLike<number>, rate: number, resolution: number): Spectrum {
  let n = powerOfTwo(rate / resolution);
  while (n > x.length) n >>= 1;
  const window = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) { window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); sum += window[i]! ** 2; }
  const power = new Float64Array(n / 2);
  const hop = n / 2;
  let pieces = 0;
  for (let start = 0; start + n <= x.length; start += hop, pieces++) {
    const re = new Float64Array(n), im = new Float64Array(n);
    let mean = 0;
    for (let i = 0; i < n; i++) mean += x[start + i]!;
    mean /= n;
    for (let i = 0; i < n; i++) re[i] = (x[start + i]! - mean) * window[i]!;
    fft(re, im);
    for (let k = 1; k < n / 2; k++) power[k]! += (2 * (re[k]! ** 2 + im[k]! ** 2)) / (n * sum);
  }
  for (let k = 0; k < power.length; k++) power[k]! /= Math.max(1, pieces);
  return { step: rate / n, power };
}

export function between(s: Spectrum, from: number, to: number): number {
  let sum = 0;
  for (let k = Math.max(1, Math.ceil(from / s.step)); k <= Math.min(s.power.length - 1, Math.floor(to / s.step)); k++) sum += s.power[k]!;
  return sum;
}

/** The outline of the shaking inside one band: band-pass, then the size of the analytic signal. Thinned to about `outRate`. */
export function envelope(x: ArrayLike<number>, rate: number, from: number, to: number, outRate: number): { rate: number; y: Float64Array } {
  let n = powerOfTwo(x.length);
  if (n > x.length) n >>= 1;
  const re = new Float64Array(n), im = new Float64Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) mean += x[i]!;
  mean /= n;
  for (let i = 0; i < n; i++) re[i] = x[i]! - mean;
  fft(re, im);
  const lo = Math.round((from * n) / rate), hi = Math.min(n / 2 - 1, Math.round((to * n) / rate));
  // Move the band down to zero: the size of the analytic signal does not change, and a short transform is enough.
  const m = Math.min(n, powerOfTwo(Math.max(hi - lo + 1, (outRate * n) / rate)));
  const a = new Float64Array(m), b = new Float64Array(m);
  for (let k = lo; k <= hi; k++) { a[k - lo] = re[k]!; b[k - lo] = -im[k]!; }
  fft(a, b);
  const y = new Float64Array(m);
  for (let i = 0; i < m; i++) y[i] = (2 / n) * Math.hypot(a[i]!, b[i]!);
  return { rate: (rate * m) / n, y };
}
