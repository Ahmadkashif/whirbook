// The report for the machine's owner, as a page behind a link and as a PDF.
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import type { Chart } from "../engine/chart.ts";
import { orders } from "../engine/bearing.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Desk } from "./desk.ts";
import { GRADES, type MachineRow, MEANS, PARTS, type RecordingRow, type Sent, type SpindleRow, type StepCall, type VisitRow, type LifeRow } from "./types.ts";
import { bandWords, evidence, longDay, restsOn, stepLong, stepName } from "./words.ts";
import { db } from "../server/db.ts";

export const FOOT = "The program compares sound and shaking. It can miss damage, and it can point at a healthy bearing. A person made this call. It doesn't say that the machine is safe to run, or when it will fail.";
export type Lines = { now: number[]; past: number[] | null; step: number; band: [number, number]; marks: { at: number; name: string }[] };
/** The band where the strongest pattern was seen, now and in one good recording from the past. */
export function linesOf(s: StepCall, chartOf: (id: string) => Chart | null): Lines | null {
  const now = s.recordings[0] ? chartOf(s.recordings[0]) : null;
  if (!now) return null;
  const first = s.call?.seen.filter((x) => x.clear).sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.strength - a.strength)[0] ?? s.call?.seen.toSorted((a, b) => b.strength - a.strength)[0], i = Math.max(0, now.bands.findIndex((b) => b.band[0] === (first?.pattern.band[0] ?? 5000))), past = s.pastIds.at(-1) ? chartOf(s.pastIds.at(-1)!) : null, o = s.bearing && orders(s.bearing);
  return { now: now.bands[i]!.db, past: past?.bands[i]?.db ?? null, step: now.step, band: now.bands[i]!.band, marks: o && first?.clear ? [1, 2].map((h) => ({ at: o[first.part] * h, name: h === 1 ? PARTS[first.part] : "twice that" })) : [] };
}
export type Report = { firm: string; machine: MachineRow; spindle: SpindleRow; visit: VisitRow; sent: Sent; steps: { s: StepCall; lines: Lines | null }[] };
export function reportOf(data: Scoped, workspaceId: string, visitId: string): Report {
  const visit = data.get<VisitRow>("visit", visitId, "That visit");
  if (!visit.decided_at || !visit.sent) throw new Oops(409, "Decide the visit first. A report always carries a person's call.");
  const sent = JSON.parse(visit.sent) as Sent, { name } = db().prepare("select name from organization where id = ?").get(workspaceId) as { name: string };
  const chartOf = (id: string) => { const r = data.find<RecordingRow>("recording", id); return r ? (JSON.parse(r.chart) as Chart) : null; };
  return { firm: name, machine: data.get("machine", visit.machine_id), spindle: data.get("spindle", data.get<LifeRow>("life", visit.life_id).spindle_id), visit, sent, steps: sent.steps.map((s) => ({ s, lines: linesOf(s, chartOf) })) };
}
export const callName = (v: VisitRow, sent: Sent) => (v.grade ? GRADES[v.grade] : GRADES[sent.grade === "cannot" ? "cannot" : "no-past"]);
export const callMeans = (v: VisitRow, sent: Sent) => MEANS[v.grade ?? (sent.grade === "cannot" ? "cannot" : "no-past")];
export const differ = (v: VisitRow, sent: Sent) => (v.grade ?? "none") !== (sent.grade === "no-past" || sent.grade === "cannot" ? "none" : sent.grade);

const plain = (font: PDFFont, text: string) => [...text.normalize("NFC").replace(/\s+/g, " ")].map((c) => { for (const t of [c, c.normalize("NFD").replace(/\p{M}/gu, "")]) { try { font.encodeText(t); if (t) return t; } catch { /* next */ } } return "?"; }).join("");
const W = 612, H = 792, M = 54, hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const ink = hex("#1b2329"), soft = hex("#4d5a63"), pale = hex("#a9b3b9"), HEAT = { fine: hex("#e0b84a"), watch: hex("#7d3d68"), look: hex("#1f4a73"), none: hex("#c9cfd2") };

export async function reportPdf(ws: Desk, visitId: string): Promise<{ bytes: Uint8Array<ArrayBuffer>; name: string }> {
  const r = reportOf(ws.data, ws.id, visitId), { visit: v, machine: m, sent } = r;
  const pdf = await PDFDocument.create(), font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(plain(font, `Spindle report, ${m.name}, ${v.day}`)); pdf.setAuthor(plain(font, r.firm)); pdf.setCreator("Whirbook"); pdf.setProducer("Whirbook"); pdf.setLanguage("en-US");
  let page: PDFPage = pdf.addPage([W, H]), y = H - M;
  const room = (n: number) => { if (y - n < M + 20) { page = pdf.addPage([W, H]); y = H - M; } };
  const put = (text: string, { size = 10.5, f = font, color = ink, gap = 5, width = W - 2 * M, x = M } = {}) => {
    let line = "";
    const out = (l: string) => { room(size * 1.35); y -= size * 1.35; page.drawText(l, { x, y, size, font: f, color }); };
    for (let w of plain(f, text).trim().split(" ")) {
      while (f.widthOfTextAtSize(w, size) > width) { let n = w.length; while (f.widthOfTextAtSize(w.slice(0, n), size) > width) n--; if (line) out(line); out(w.slice(0, n)); w = w.slice(n); line = ""; }
      const next = line ? `${line} ${w}` : w;
      if (f.widthOfTextAtSize(next, size) > width) { out(line); line = w; } else line = next;
    }
    if (line) out(line);
    y -= gap;
  };
  put(r.firm, { f: bold, size: 13 }); put(`Spindle report, ${longDay(v.day)}`, { color: soft, gap: 10 });
  put(`${m.name}, ${m.customer}`, { f: bold, size: 17, gap: 3 });
  put([m.make, m.serial && `serial ${m.serial}`, `spindle ${r.spindle.maker} ${r.spindle.model}`].filter(Boolean).join(", "), { color: soft, gap: 14 });
  page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 6, color: HEAT[v.grade ?? "none"] }); y -= 14;
  put(callName(v, sent), { f: bold, size: 21, gap: 2 }); put(callMeans(v, sent), { gap: 4 });
  put(`Decided by ${v.decided_by} on ${longDay(v.decided_on!)}. Recorded by ${v.by_name}.`, { color: soft, gap: 4 });
  if (differ(v, sent)) put(`The program said "${GRADES[sent.grade]}". The engineer decided otherwise.`, { gap: 4 });
  if (v.reason) put(`Why: ${v.reason}`, { gap: 4 });
  if (v.note) put(`Note from the visit: ${v.note}`, { gap: 4 });
  for (const { s, lines } of r.steps) {
    y -= 10; room(170); put(stepName(s.step), { f: bold, size: 12.5, gap: 1 }); put(stepLong(s.step), { size: 9.5, color: soft, gap: 5 });
    for (const e of evidence(s)) put(e, { gap: 3 });
    if (s.call) put(restsOn(s), { size: 9.5, color: soft, gap: 6 });
    if (lines) {
      room(112); const x0 = M, w = W - 2 * M, h = 70, base = y - h - 6, top = Math.max(15, ...lines.now, ...(lines.past ?? [])), draw = (a: number[], color: typeof ink, t: number) => { const dx = w / a.length; page.moveTo(0, 0); page.drawSvgPath(a.map((d, i) => `${i ? "L" : "M"}${(i * dx).toFixed(1)} ${(-(d / top) * h).toFixed(1)}`).join(""), { x: x0, y: base, borderColor: color, borderWidth: t }); };
      page.drawLine({ start: { x: x0, y: base }, end: { x: x0 + w, y: base }, thickness: 0.7, color: soft });
      for (const k of lines.marks) { const x = x0 + (k.at / (lines.step * lines.now.length)) * w; if (x < x0 + w) { page.drawLine({ start: { x, y: base }, end: { x, y: base + h + 4 }, thickness: 0.6, color: soft, dashArray: [2, 2] }); page.drawText(k.name, { x: x + 2, y: base + h, size: 7.5, font, color: soft }); } }
      if (lines.past) draw(lines.past, pale, 0.8);
      draw(lines.now, HEAT[v.grade ?? "none"] === HEAT.none ? ink : v.grade === "fine" ? ink : HEAT[v.grade!], 1);
      y = base - 4; put(`How often a knock comes back, from 0 to ${Math.round(lines.step * lines.now.length)} times a turn, in the sound from ${bandWords(lines.band)}.${lines.past ? " Pale: one good recording from the past." : ""}`, { size: 8.5, color: soft });
    }
  }
  y -= 8; put(FOOT, { size: 9.5 });
  const pages = pdf.getPages(); pages.forEach((p, i) => p.drawText(`Page ${i + 1} of ${pages.length}`, { x: M, y: 30, size: 8.5, font, color: soft }));
  const name = `spindle-report-${m.name}-${v.day}.pdf`.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
  return { bytes: new Uint8Array(await pdf.save()) as Uint8Array<ArrayBuffer>, name };
}
