/** What can't be used, in words for the engineer. */
export class Unreadable extends Error {}

export const G = 9.80665;
export type Unit = "g" | "m/s2";
export type Look = {
  kind: "csv" | "wav";
  /** Names of the columns or channels that hold numbers. */
  columns: string[];
  /** Which column is time, or -1. */
  time: number;
  /** Samples a second, when the file says so. */
  rate: number | null;
  samples: number;
  /** A unit seen in the heading of each column. */
  units: (Unit | null)[];
};
export type Table = Look & { data: Float64Array[]; spoiled: number };

export function readRecording(bytes: Uint8Array): Table {
  return bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 ? readWav(bytes) : readCsv(bytes);
}

function readWav(bytes: Uint8Array): Table {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (bytes.length < 44 || tag(8) !== "WAVE") throw new Unreadable("This WAV file is broken: its opening is missing.");
  let format = 0, channels = 0, rate = 0, bits = 0, block = 0;
  for (let at = 12; at + 8 <= bytes.length;) {
    const id = tag(at), size = v.getUint32(at + 4, true), body = at + 8;
    if (id === "fmt ") {
      if (body + 16 > bytes.length) break;
      format = v.getUint16(body, true); channels = v.getUint16(body + 2, true); rate = v.getUint32(body + 4, true); block = v.getUint16(body + 12, true); bits = v.getUint16(body + 14, true);
      if (format === 0xfffe && size >= 26) format = v.getUint16(body + 24, true);
    } else if (id === "data") {
      const known = (format === 1 && [16, 24, 32].includes(bits)) || (format === 3 && [32, 64].includes(bits));
      if (!known || !channels || !rate || block !== (channels * bits) / 8) throw new Unreadable("We read WAV files with 16, 24 or 32 bits a sample. This one is packed another way. Save it again as plain WAV.");
      const samples = Math.floor(Math.min(size, bytes.length - body) / block), wide = bits / 8;
      const data = Array.from({ length: channels }, () => new Float64Array(samples));
      for (let i = 0; i < samples; i++) for (let c = 0; c < channels; c++) {
        const p = body + i * block + c * wide;
        data[c]![i] = format === 3 ? (bits === 32 ? v.getFloat32(p, true) : v.getFloat64(p, true))
          : bits === 16 ? v.getInt16(p, true) / 32768 : bits === 24 ? ((v.getUint8(p) | (v.getUint8(p + 1) << 8) | (v.getInt8(p + 2) << 16))) / 8388608 : v.getInt32(p, true) / 2147483648;
      }
      return { kind: "wav", columns: data.map((_, i) => `Channel ${i + 1}`), time: -1, rate, samples, units: data.map(() => null), data, spoiled: 0 };
    }
    at = body + size + (size % 2);
  }
  throw new Unreadable("This WAV file has no recording in it.");
}

const unitOf = (name: string): Unit | null => /m\s*\/\s*s\s*(\^?2|²)|m s-2|ms-2/i.test(name) ? "m/s2" : /[[(]\s*g\s*[\])]|\bg\b/i.test(name) ? "g" : null;

function readCsv(bytes: Uint8Array): Table {
  const text = new TextDecoder(bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : "utf-8").decode(bytes).replace(/^\uFEFF/, "");
  const head = text.slice(0, 20_000).split(/\r?\n/);
  if (text.length > 20_000) head.pop();
  // The separator that gives the same number of cells, all numbers, on the most lines.
  let best = { sep: ",", comma: false, cells: 0, score: 0 };
  for (const [sep, comma] of [[";", true], ["\t", true], [";", false], ["\t", false], [",", false], [" ", false]] as [string, boolean][]) {
    const counts = new Map<number, number>();
    for (const line of head) {
      const cells = split(line, sep);
      if (cells.length && cells.every((c) => !Number.isNaN(num(c, comma)))) counts.set(cells.length, (counts.get(cells.length) ?? 0) + 1);
    }
    for (const [cells, n] of counts) if (n * (cells > 1 ? 1.01 : 1) > best.score) best = { sep, comma, cells, score: n * (cells > 1 ? 1.01 : 1) };
  }
  if (best.score < 5) throw new Unreadable("We found no columns of numbers in this file. Export the recording as CSV with one row for each sample, or as WAV.");
  const { sep, comma, cells } = best;
  const first = head.findIndex((l) => { const c = split(l, sep); return c.length === cells && c.every((x) => !Number.isNaN(num(x, comma))); });
  const heading = first > 0 ? split(head[first - 1]!, sep) : [];
  const columns = Array.from({ length: cells }, (_, i) => (heading.length === cells ? heading[i]!.replace(/^"|"$/g, "") : "") || `Column ${i + 1}`);

  const guess = Math.ceil(text.length / Math.max(4, head[first]!.length)) + 1000;
  let data = Array.from({ length: cells }, () => new Float64Array(guess)), rows = 0, spoiled = 0, line = 0;
  for (let at = 0; at < text.length; line++) {
    let end = text.indexOf("\n", at);
    if (end < 0) end = text.length;
    if (line >= first) {
      const row = text.slice(at, end).trim();
      if (row) {
        const c = split(row, sep);
        if (rows === data[0]!.length) data = data.map((d) => { const bigger = new Float64Array(d.length * 2); bigger.set(d); return bigger; });
        const values = c.map((x) => num(x, comma));
        if (c.length !== cells || values.some(Number.isNaN)) spoiled++;
        else { for (let i = 0; i < cells; i++) data[i]![rows] = values[i]!; rows++; }
      }
    }
    at = end + 1;
  }
  data = data.map((d) => d.slice(0, rows));
  const steady = data.findIndex((d) => { const step = d[1]! - d[0]!; if (!(step > 0) || rows < 5) return false; const whole = (d[rows - 1]! - d[0]!) / (rows - 1); return whole > 0 && Math.abs(d[rows >> 1]! - d[0]! - whole * (rows >> 1)) < Math.abs(d[rows - 1]! - d[0]!) * 0.02 && d.every((x, i) => i === 0 || x > d[i - 1]!); });
  let rate: number | null = null;
  if (steady >= 0) {
    const d = data[steady]!, name = columns[steady]!;
    // With rows missing the average step is too long, so take the usual one.
    const step = spoiled ? [...d.slice(1).map((v, i) => v - d[i]!)].sort((a, b) => a - b)[rows >> 1]! : (d[rows - 1]! - d[0]!) / (rows - 1);
    const seconds = /\bms\b|milli/i.test(name) ? step / 1000 : /[µu]s\b|micro/i.test(name) ? step / 1e6 : step;
    // A plain row number is not a time.
    if (!(Math.abs(step - 1) < 1e-9 && seconds === step)) {
      rate = 1 / seconds;
      let gaps = 0;
      for (let i = 1; i < rows; i++) if (d[i]! - d[i - 1]! > step * 2.5) gaps++;
      if (gaps) spoiled += gaps;
      if (Math.abs(rate - Math.round(rate)) < rate * 1e-3) rate = Math.round(rate);
    }
  }
  if (rate === null) {
    const said = head.slice(0, first).join("\n").match(/(?:sampl\w*\s*(?:rate|freq\w*)|\bfs\b)\D{0,12}([\d.]+)\s*(k?hz)?/i);
    if (said) rate = Number(said[1]) * (/^k/i.test(said[2] ?? "") ? 1000 : 1) || null;
  }
  return { kind: "csv", columns, time: steady, rate, samples: rows, units: columns.map(unitOf), data, spoiled };
}

const split = (line: string, sep: string) => { const t = line.trim(); return t ? (sep === " " ? t.split(/\s+/) : t.split(sep)).map((c) => c.trim()) : []; };
const num = (c: string, comma: boolean) => (c === "" ? NaN : comma && c.includes(",") ? (c.includes(".") ? NaN : Number(c.replace(",", "."))) : Number(c));

export type Trouble = { stop: boolean; words: string };
/** What is wrong with one channel before anything is worked out from it. x is in m/s2. */
export function troubles(x: Float64Array, rate: number, rpm: number, spoiled = 0): Trouble[] {
  const out: Trouble[] = [], n = x.length, seconds = n / rate;
  const stop = (words: string) => out.push({ stop: true, words });
  if (rate < 5000) stop(`This was recorded at ${Math.round(rate).toLocaleString("en-US")} samples a second. Bearing damage shows above that range, so it can't be judged. Use a sensor that takes 10,000 a second or more.`);
  if (seconds < 4) stop(`The recording lasts ${seconds.toFixed(1)} seconds. We need at least 4.`);
  else if ((seconds * rpm) / 60 < 40) stop(`The shaft turns only ${Math.floor((seconds * rpm) / 60)} times in this recording. We need at least 40 turns.`);
  if (spoiled > Math.max(2, n * 1e-4)) stop(`${spoiled.toLocaleString("en-US")} rows are missing or broken, so there are holes in the recording.`);
  if (!n) return out;
  let max = -Infinity, min = Infinity, sum = 0;
  for (const v of x) { if (v > max) max = v; if (v < min) min = v; sum += v; }
  const mean = sum / n;
  if (max === min) { stop("The recording is one flat line. The sensor was not connected or not switched on."); return out; }
  let cut = 0, run = 0, flat = 0, still = 1, longest = 1, square = 0;
  const near = (max - min) * 1e-6;
  for (let i = 0; i < n; i++) {
    square += (x[i]! - mean) ** 2;
    if (x[i]! >= max - near || x[i]! <= min + near) { if (++run === 3) cut++; } else run = 0;
    if (i && x[i] === x[i - 1]) { if (++still > longest) longest = still; } else still = 1;
  }
  flat = longest / rate;
  if (cut >= 3) stop("The tops of the wave are cut off. The sensor was set too sensitive for this machine. Choose a larger range and record again.");
  else if (flat > 0.05) stop(`The signal stands still for ${(flat * 1000).toFixed(0)} thousandths of a second. A cable or a wireless link dropped out.`);
  if (rate < 20_000 && !out.some((t) => t.stop)) out.push({ stop: false, words: `This sensor hears up to about ${Math.round((rate * 0.42) / 1000)} kHz. Early bearing damage often shows higher up, so a quiet result says less.` });
  return out;
}
