import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { beforeAll, describe, expect, test } from "vitest";
import { db } from "@/server/db";
import type { Sent } from "@/product/types";
import { evidence } from "@/product/words";
import { REAR, TALES } from "@/product/story";
import { Browser, type Person, signUp } from "./helpers";
import { addMachine, day, form, machineBody, past, send, shop, startVisit, table, visit, wavFile } from "./shop";

const words = async (r: Response) => [r.status, (await r.json()).error] as [number, string];
const sentOf = (id: string) => JSON.parse((db().prepare("select sent from visit where id = ?").get(id) as { sent: string }).sent) as Sent;
const worn = [{ hit: 26, part: "inner" as const }, { hit: 26, part: "inner" as const }];
const none = { grade: null, reason: "", good: false };
/** What the program said, from a decided visit. It is decided without a grade, with a reason, so any call passes. */
const said = async (p: Person, id: string) => { await p.ok("POST", `/api/visits/${id}/decision`, { ...none, reason: "test" }); return sentOf(id); };
let p: Person;
beforeAll(async () => { p = await signUp(); });

describe("the call", () => {
  test("three good visits, then fine, and a new damaged spot becomes look inside soon", async () => {
    const m = await addMachine(p); const [first] = await past(p, m);
    expect(sentOf(first!).grade).toBe("no-past");
    const quiet = await visit(p, m, 50, [{}, {}], null);
    expect((await said(p, quiet)).grade).toBe("fine");
    const s = await said(p, await visit(p, m, 2, worn, null));
    expect(s.grade).toBe("look"); expect(s.steps[0]!.pastDays).toEqual([day(300), day(200), day(100)]);
    expect(evidence(s.steps[0]!).join(" ")).toContain("damaged inner ring");
  });
  test("one recording is never enough for look inside soon", async () => {
    const m = await addMachine(p); await past(p, m); const s = await said(p, await visit(p, m, 2, worn.slice(1), null));
    expect(s.grade).toBe("watch"); expect(evidence(s.steps[0]!).join(" ")).toContain("Take a second one");
  });
  test("a bearing that is bad on the first day is shown, not hidden behind a missing past", async () => {
    const s = await said(p, await visit(p, await addMachine(p), 0, worn, null));
    expect(s.grade).toBe("watch"); expect(evidence(s.steps[0]!).join(" ")).toContain("There is no past to say how long it has been there.");
  });
  test("without bearing sizes a rise is watch at most, and the page says that no pattern can be seen", async () => {
    const s = await shop(p, { sized: false }), { machine } = await p.ok("POST", "/api/machines", machineBody(s, "Router")), m = { ...s, id: machine.id }; await past(p, m);
    const out = await said(p, await visit(p, m, 1, worn, null)); expect(out.grade).toBe("watch"); expect(evidence(out.steps[0]!).join(" ")).toContain("aren't filled in");
  });
  test("wrong bearing sizes never turn a rise into fine", async () => {
    const m = await addMachine(p); await past(p, m); const v = await visit(p, m, 1, worn, null), s = db().prepare("select maker, model from spindle where id = ?").get(m.spindle) as object;
    await p.ok("PUT", `/api/spindles/${m.spindle}`, { ...s, max_rpm: null, source: "", bearings: [{ ...REAR, place: "front", rollers: 9, rollerMm: 9, pitchMm: 61, angleDeg: 25 }] });
    expect((await said(p, v)).grade).toBe("watch");
  });
  test("the past doesn't roll: only visits named good count, and taking one out changes the next call", async () => {
    const m = await addMachine(p), good = await past(p, m); await visit(p, m, 60, [{}, {}], { grade: "fine", reason: "", good: false });
    const v = await visit(p, m, 1, [{}, {}], null); await p.ok("PATCH", `/api/visits/${good[0]}`, { good: false });
    const s = await said(p, v); expect(s.grade).toBe("no-past"); expect(s.steps[0]!.pastDays).toEqual([day(200), day(100)]);
  });
});

describe("what can't be compared", () => {
  test("another sensor gives no grade and says why", async () => {
    const m = await addMachine(p), other = await shop(p); await past(p, m);
    const v = await startVisit(p, m, 1, other.sensor); for (let i = 0; i < 2; i++) expect((await send(p, v, wavFile())).status).toBe(200);
    const s = await said(p, v); expect(s.grade).toBe("cannot"); expect(evidence(s.steps[0]!).join(" ")).toMatch(/3 good recordings can't be compared with this one. This one was taken with Stick/);
  });
  test("another routine, so another speed or spot, gives no grade", async () => {
    const m = await addMachine(p); await past(p, m);
    const { routine } = await p.ok("POST", "/api/routines", { name: "Other spot", steps: [{ place: "front", spot: "3 o'clock", direction: "level", rpm: 3000, seconds: 5 }] });
    await p.ok("PATCH", `/api/machines/${m.id}`, { routine_id: routine.id });
    const s = await said(p, await visit(p, m, 1, [{}, {}], null)); expect(s.grade).toBe("cannot"); expect(evidence(s.steps[0]!).join(" ")).toContain("3 o'clock");
  });
  test("a step that nobody recorded is said, and the visit isn't fine", async () => {
    const s = await shop(p, { steps: [{ place: "front", spot: "", direction: "upright", rpm: 3000, seconds: 5 }, { place: "rear", spot: "", direction: "upright", rpm: 3000, seconds: 5 }] }), { machine } = await p.ok("POST", "/api/machines", machineBody(s, "Two")), m = { ...s, id: machine.id };
    for (const ago of [90, 60, 30]) await visit(p, m, ago, [{ step: 0 }, { step: 1 }]);
    const out = await said(p, await visit(p, m, 1, [{ step: 0 }, { step: 0 }], null)); expect(out.steps.map((x) => x.grade)).toEqual(["fine", "cannot"]); expect(out.grade).toBe("cannot");
  });
});

describe("files", () => {
  let v: string, csv: string;
  beforeAll(async () => {
    v = await startVisit(p, await addMachine(p)); const s = await shop(p), { sensor } = await p.ok("POST", "/api/sensors", { name: "Logger", kind: "g", factor: 1, mount: "" });
    csv = await startVisit(p, { id: (await p.ok("POST", "/api/machines", machineBody(s, "CSV"))).machine.id, sensor: sensor.id });
  });
  test("a CSV with a time column is read", async () => { expect((await send(p, csv, table())).status).toBe(200); });
  test("the same file can't be added twice", async () => { const f = wavFile(); expect((await send(p, v, f)).status).toBe(200); expect(await words(await send(p, v, f))).toEqual([409, expect.stringContaining("This same file is already on VMC 1")]); });
  test("several channels and no rate are asked about, and the column is remembered", async () => {
    const f = () => table({ head: "x,y", rows: (a) => `${(a / 20).toFixed(6)},${(a / 9.80665).toFixed(6)}` }), one = f();
    expect(await (await send(p, csv, one)).json()).toEqual({ choose: { columns: ["x", "y"], rate: true } });
    expect((await send(p, csv, one, { column: "y", rate: 12800 })).status).toBe(200);
    expect(await (await send(p, csv, f())).json()).toEqual({ choose: { columns: null, rate: true } });
  });
  test.each([
    ["cut tops", () => table({ rows: (a, i) => `${i / 12800},${Math.max(-0.2, Math.min(0.2, a / 9.80665))}` }), /cut off/],
    ["a dead signal", () => table({ rows: (_, i) => `${i / 12800},0.01` }), /flat line/],
    ["too short", () => table({ seconds: 2 }), /second/],
    ["units that disagree with the sensor", () => table({ head: "time,acc (m/s2)" }), /One of them is wrong/],
    ["words", () => new File(["hello there"], "a.csv", { type: "text/csv" }), /./],
    ["a sound file for a table sensor", () => wavFile(), /WAV/],
  ])("%s is refused with a reason", async (_, file, why) => { const [status, error] = await words(await send(p, csv, file())); expect(status).toBe(422); expect(error).toMatch(why); });
});

describe("the person decides", () => {
  test("a different call needs a reason, and both are kept", async () => {
    const m = await addMachine(p); await past(p, m); const v = await visit(p, m, 1, [{}, {}], null), post = (b: object) => p.post(`/api/visits/${v}/decision`, b);
    expect((await words(await post({ grade: "look", reason: "", good: false })))[1]).toContain("Say why"); expect((await post({ grade: "look", reason: "Runs hot", good: true })).status).toBe(400);
    expect((await post({ grade: "look", reason: "Runs hot", good: false })).status).toBe(200);
    expect(db().prepare("select grade, reason, json_extract(sent, '$.grade') ours from visit where id = ?").get(v)).toEqual({ grade: "look", reason: "Runs hot", ours: "fine" });
    expect((await p.call("PATCH", `/api/visits/${v}`, { good: true })).status).toBe(400);
    expect((await send(p, v, wavFile())).status).toBe(409);
  });
  test("a decided call doesn't change when the sizes or the past change later", async () => {
    const m = await addMachine(p), [a] = await past(p, m), v = await visit(p, m, 1, worn, { grade: "look", reason: "", good: false }), before = JSON.stringify(sentOf(v));
    await p.ok("PATCH", `/api/visits/${a}`, { good: false }); await p.ok("PUT", `/api/spindles/${m.spindle}`, { maker: "Larch", model: `x${m.spindle}`, max_rpm: null, source: "", bearings: [] });
    expect(JSON.stringify(sentOf(v))).toBe(before);
  });
  test("only the latest call can be taken back, and not after the spindle was opened", async () => {
    const m = await addMachine(p), all = await past(p, m); expect((await p.call("DELETE", `/api/visits/${all[0]}/decision`)).status).toBe(409); await p.ok("DELETE", `/api/visits/${all[2]}/decision`);
    await p.ok("POST", `/api/visits/${all[2]}/decision`, { grade: "watch", reason: "x", good: false }); await p.ok("POST", `/api/machines/${m.id}/openings`, form({ day: day(5), finding: "nothing", part: "", after: "opened", note: "" }));
    expect((await p.call("DELETE", `/api/visits/${all[2]}/decision`)).status).toBe(409);
  });
});

describe("what was found inside", () => {
  test("it stands beside the last call, starts a new past, and can be taken out", async () => {
    const m = await addMachine(p); await past(p, m); const v = await visit(p, m, 10, worn, { grade: "look", reason: "", good: false });
    const { opening } = await p.ok("POST", `/api/machines/${m.id}/openings`, form({ day: day(8), finding: "bearing", part: "inner", after: "rebuilt", note: "Flaked" })); expect(opening.visit_id).toBe(v);
    const next = await visit(p, m, 5, [{}, {}], null), s = await said(p, next); expect(s.grade).toBe("no-past"); expect(s.steps[0]!.pastDays).toEqual([]);
    expect((await p.call("DELETE", `/api/openings/${opening.id}`)).status).toBe(409);
    await p.ok("DELETE", `/api/visits/${next}/decision`); await p.ok("DELETE", `/api/visits/${next}`); await p.ok("DELETE", `/api/openings/${opening.id}`);
    expect((await said(p, await visit(p, m, 4, [{}, {}], null))).steps[0]!.pastDays).toHaveLength(3);
  });
  test("another spindle model needs its opening first, so old recordings keep their own bearing", async () => {
    const m = await addMachine(p), other = await shop(p); await visit(p, m, 20); expect((await words(await p.call("PATCH", `/api/machines/${m.id}`, { spindle_id: other.spindle })))[1]).toContain("Opened or changed");
    await p.ok("POST", `/api/machines/${m.id}/openings`, form({ day: day(8), finding: "unknown", part: "", after: "new", note: "" })); await p.ok("PATCH", `/api/machines/${m.id}`, { spindle_id: other.spindle });
    expect(db().prepare("select spindle_id from life where machine_id = ? order by created_at").all(m.id)).toEqual([{ spindle_id: m.spindle }, { spindle_id: other.spindle }]);
  });
  test("the count comes from the firm's own openings, with unknown ones left out", async () => {
    const o = await signUp(), rows: string[][] = [];
    for (const [i, finding] of ["bearing", "other", "unknown"].entries()) { const m = await addMachine(o, `M${i}`); await visit(o, m, 9, [{}], { grade: "look", reason: "Heard it", good: false }); await o.ok("POST", `/api/machines/${m.id}/openings`, form({ day: day(8), finding, part: "", after: "rebuilt", note: "" })); }
    const text = await (await o.get("/api/results")).text(); for (const l of text.trim().split("\r\n").slice(1)) rows.push(l.split(",")); expect(rows.map((r) => [r[3], r[5]]).sort()).toEqual([["Look inside soon", "Another fault"], ["Look inside soon", "Bearing damage"], ["Look inside soon", "Not told"]]);
  });
});

describe("orders of days, sizes and tidying", () => {
  test("days that can't be are refused", async () => {
    const m = await addMachine(p); await visit(p, m, 10); const at = (d: string) => p.post(`/api/machines/${m.id}/visits`, { day: d, sensor_id: m.sensor, note: "" });
    for (const d of [day(20), day(-3), "2026-02-30", day(900)]) expect((await at(d)).status, d).toBe(400); expect((await at(day(0))).status).toBe(200); expect((await at(day(0))).status).toBe(409);
  });
  test("bearing sizes that can't be are refused in plain words", async () => {
    const put = (b: object) => p.post("/api/spindles", { maker: "A", model: `B${Math.random()}`, max_rpm: null, source: "", bearings: [{ ...REAR, ...b }] });
    for (const b of [{ rollers: 2 }, { rollerMm: 90 }, { angleDeg: 95 }, { rollers: 60 }]) { const [status, error] = await words(await put(b)); expect([status, error]).toEqual([400, expect.stringContaining("Rear bearing.")]); }
  });
  test("things in use stay, unused ones go, and out of use ones can't be picked", async () => {
    const m = await addMachine(p); await visit(p, m, 10); for (const u of [`sensors/${m.sensor}`, `routines/${m.routine}`, `spindles/${m.spindle}`]) expect((await p.call("DELETE", `/api/${u}`)).status, u).toBe(409);
    await p.ok("PATCH", `/api/sensors/${m.sensor}`, { retired: true }); expect((await p.post(`/api/machines/${m.id}/visits`, { day: day(0), sensor_id: m.sensor, note: "" })).status).toBe(409);
    const spare = await shop(p); for (const u of [`sensors/${spare.sensor}`, `routines/${spare.routine}`, `spindles/${spare.spindle}`]) await p.ok("DELETE", `/api/${u}`);
  });
  test("deleting a machine takes its recordings and files with it", async () => {
    const o = await signUp(), m = await addMachine(o), left = () => (db().prepare("select (select count(*) from file where workspace_id = @w) + (select count(*) from recording where workspace_id = @w) + (select count(*) from visit where workspace_id = @w) n").get({ w: o.ws }) as { n: number }).n;
    await past(o, m); expect(left()).toBe(9); await o.ok("DELETE", `/api/machines/${m.id}`); expect(left()).toBe(0);
  });
});

test("the report says who decided, what the evidence was and what it doesn't promise", async () => {
  const m = await addMachine(p, "Fräse 1"); await past(p, m); const v = await visit(p, m, 1, worn, { grade: "watch", reason: "Operator hears nothing yet.", good: false }), open = await visit(p, m, 0, [{}], null);
  expect((await p.get(`/api/visits/${open}/report`)).status).toBe(409);
  const doc = await getDocument({ data: new Uint8Array(await (await p.get(`/api/visits/${v}/report`)).arrayBuffer()) }).promise; let text = "";
  for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map((x) => ("str" in x ? x.str : "")).join(" ");
  for (const w of ["Fräse 1", "Workshop", "Watch", `Decided by ${p.email.split("@")[0]}`, 'The program said "Look inside soon"', "Operator hears nothing yet.", "damaged inner ring", "Compared with 3 good recordings", "safe to run, or when it will fail"]) expect(text.replace(/\s+/g, " ")).toContain(w);
});

test("the sample tells the story it was written for", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample"); const { machines } = await s.ok("GET", "/api/machines"), grade = Object.fromEntries(machines.map((m: { name: string; grade: string; open: string | null }) => [m.name, [m.grade, !!m.open]]));
  expect(machines).toHaveLength(TALES.length); expect(grade).toMatchObject({ "VMC 2": ["watch", true], "Lathe 3": [null, true], "HMC 1": ["no-past", true], "VMC 4": ["fine", false], "VMC 1": ["watch", false], "Router 5": ["fine", false] });
  for (const [name, want] of [["VMC 2", "look"], ["Lathe 3", "watch"], ["HMC 1", "cannot"]] as const) { const id = machines.find((m: { name: string }) => m.name === name).open; await s.ok("POST", `/api/visits/${id}/decision`, { ...none, reason: "x" }); expect(sentOf(id).grade, name).toBe(want); }
  const f = await s.get("/api/sample-file?name=sample-front-1.wav"); expect(f.headers.get("content-type")).toContain("audio/wav"); expect((await s.get("/api/sample-file?name=../x")).status).toBe(404);
});
