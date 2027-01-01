import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { type Desk } from "@/product/desk";
import { reportPdf } from "@/product/papers";
import { addDays } from "@/product/words";
import { db } from "@/server/db";
import { today } from "@/server/zone";
import { currentWorkspace, type Workspace } from "@/server/workspace";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { type Person, signUp } from "./helpers";
import { form, machineBody, send, shop, wavFile } from "./shop";

let here: Workspace;
vi.mock("@/server/page", () => ({ pageWorkspace: async () => here }));
vi.mock("next/navigation", async (real) => ({ ...(await real<object>()), useRouter: () => ({}) }));
const at = (time: string) => vi.setSystemTime(new Date(time));
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
afterEach(() => { vi.useRealTimers(); });

const workspace = async (p: Person) => (await currentWorkspace(new Headers({ cookie: [...p.cookies].map(([k, v]) => `${k}=${v}`).join("; ") })))!;
const firm = async (zone?: string) => { const p = await signUp("Zoned"); if (zone) await p.ok("PUT", "/api/workspace/zone", { zone }); return p; };
/** A machine whose last visit was `ago` days before `day`, due every 30 days. */
async function visited(p: Person, day: string, ago: number) {
  const s = await shop(p), { machine } = await p.ok("POST", "/api/machines", machineBody(s, "VMC 1", { started: addDays(day, -400), every: 30 }));
  const { visit } = await p.ok("POST", `/api/machines/${machine.id}/visits`, { day: addDays(day, -ago), sensor_id: s.sensor, note: "" });
  expect((await send(p, visit.id, wavFile())).status).toBe(200);
  await p.ok("POST", `/api/visits/${visit.id}/decision`, { grade: null, reason: "", good: true });
  return { ...s, id: machine.id as string, visit: visit.id as string };
}
const card = async (p: Person) => { here = await workspace(p); const { default: Page } = await import("@/app/app/page"); return renderToStaticMarkup(await Page({ params: Promise.resolve({}), searchParams: Promise.resolve({}) })); };
const report = async (p: Person, visit: string) => {
  const { bytes } = await reportPdf((await workspace(p)) as Desk, visit), page = await (await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise).getPage(1);
  return (await page.getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join(" ");
};
const defaults = (html: string) => [...html.matchAll(/<input[^>]*type="date"[^>]*>/g)].map(([tag]) => [/ value="([^"]*)"/.exec(tag)?.[1], / max="([^"]*)"/.exec(tag)?.[1]]);

describe.each([
  ["nothing chosen, so New York", undefined, "2027-03-10T01:00:00Z", "2027-03-09"],
  ["New York", "America/New_York", "2027-03-10T01:00:00Z", "2027-03-09"],
  ["Los Angeles", "America/Los_Angeles", "2027-03-10T01:00:00Z", "2027-03-09"],
  ["Tokyo, same day as UTC", "Asia/Tokyo", "2027-03-10T01:00:00Z", "2027-03-10"],
  ["Tokyo, a day ahead of UTC", "Asia/Tokyo", "2027-03-09T20:00:00Z", "2027-03-10"],
])("%s", (_, zone, time, day) => {
  test("today, the dates offered, the days allowed, what is due and the day of a decision", async () => {
    at(time);
    const p = await firm(zone), m = await visited(p, day, 29), ws = await workspace(p);
    expect(today(ws)).toBe(day);

    expect((await p.ok("GET", "/api/machines")).machines[0].due).toBe(addDays(day, 1));
    expect(await card(p)).toContain("Next by"); // due tomorrow, so not yet due

    const { default: New } = await import("@/app/app/machines/new/page"), { default: One } = await import("@/app/app/machines/[id]/page");
    expect(defaults(renderToStaticMarkup(await New()))).toEqual([[day, day]]);
    expect(defaults(renderToStaticMarkup(await One({ params: Promise.resolve({ id: m.id }), searchParams: Promise.resolve({}) })))).toEqual([[day, day], [day, day]]); // a visit and an opening

    const words = await report(p, m.visit);
    expect(words).toContain(`on ${new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}`);

    const ask = (d: string) => p.post(`/api/machines/${m.id}/visits`, { day: d, sensor_id: m.sensor, note: "" });
    const open = (d: string) => p.call("POST", `/api/machines/${m.id}/openings`, form({ day: d, finding: "nothing", part: "", after: "opened", note: "" }));
    for (const r of [await ask(addDays(day, 1)), await open(addDays(day, 1)), await p.post("/api/machines", machineBody(m, "VMC 2", { started: addDays(day, 1) }))]) expect([r.status, (await r.json()).error]).toEqual([400, "That day is still to come."]);
    expect((await open(day)).status).toBe(200); expect((await ask(day)).status).toBe(200);
  });
  test("a machine due today is due today, not a day late", async () => {
    at(time); const p = await firm(zone); await visited(p, day, 30);
    expect(await card(p)).toContain("Next is due today");
  });
});

test("a new zone doesn't move a day that is already saved, or the day of a decision in a report", async () => {
  at("2027-01-15T01:00:00Z"); const p = await firm("America/New_York"), m = await visited(p, "2027-01-14", 29), all = () => ["life", "visit", "opening"].map((t) => db().prepare(`select * from "${t}" where workspace_id = ?`).all(p.ws)), before = all();
  expect(before[1]).toEqual([expect.objectContaining({ decided_on: "2027-01-14" })]);
  for (const zone of ["Pacific/Honolulu", "Pacific/Auckland"]) { await p.ok("PUT", "/api/workspace/zone", { zone }); expect(all()).toEqual(before); expect(await report(p, m.visit)).toContain("on January 14, 2027"); }
});
