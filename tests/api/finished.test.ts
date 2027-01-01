import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import Database from "better-sqlite3";
import { expect, test } from "vitest";
import { askOwner } from "@/product/finished";
import { db } from "@/server/db";
import { join, type Person, signUp } from "./helpers";
import { addMachine, day, form, send, shop, startVisit, visit, wavFile } from "./shop";

const no = { grade: null, reason: "test", good: false };
const taken = (v: string) => (db().prepare("select id from recording where visit_id = ? order by created_at, id").all(v) as { id: string }[]).map((r) => r.id);
const marks = (v: string) => [(db().prepare("select finished_at is not null f from visit where id = ?").get(v) as { f: number }).f, ...(db().prepare("select proof_at is not null p from recording where visit_id = ? order by created_at, id").all(v) as { p: number }[]).map((r) => r.p)];
const refused = async (p: Person, url: string, words: RegExp) => { const r = await p.call("DELETE", url); expect([url, r.status]).toEqual([url, 403]); expect((await r.json()).error).toMatch(words); };
const ask = /Only an owner can [a-z ]+\. Ask person\d+\.$/;
const lines = (p: Person, action: string) => db().prepare("select user_name, subject, before from audit where workspace_id = ? and action = ?").all(p.ws, action) as { user_name: string; subject: string; before: string | null }[];

test("a member can delete a visit that was never decided, and its recordings", async () => {
  const o = await signUp(), m = await join(o), x = await addMachine(o), v = await visit(m, x, 5, [{}, {}], null);
  expect(marks(v)).toEqual([0, 0, 0]); await m.ok("DELETE", `/api/recordings/${taken(v)[0]}`); await m.ok("DELETE", `/api/visits/${v}`);
});

test("a decided visit and the recordings it had need an owner, also after the call is taken back", async () => {
  const o = await signUp(), m = await join(o), x = await addMachine(o), v = await visit(m, x, 5, [{}, {}], no), [a, b] = taken(v), files = () => (db().prepare("select count(*) n from file where workspace_id = ?").get(o.ws) as { n: number }).n;
  expect(marks(v)).toEqual([1, 1, 1]);
  for (const url of [`/api/visits/${v}`, `/api/recordings/${a}`]) for (const p of [m, o]) expect((await p.call("DELETE", url)).status).toBe(409); // still decided
  await m.ok("DELETE", `/api/visits/${v}/decision`); expect(marks(v)).toEqual([1, 1, 1]);
  expect(JSON.parse(lines(o, "visit.reopened")[0]!.before!)).toMatchObject({ call: "No grade", reason: "test", by: m.email.split("@")[0] });
  await refused(m, `/api/visits/${v}`, ask); for (const r of [a, b]) await refused(m, `/api/recordings/${r}`, ask);
  const file = (db().prepare("select file_id from recording where id = ?").get(a) as { file_id: string }).file_id; expect((await m.call("DELETE", `/api/files/${file}`)).status).toBe(409);

  // One added now is not proof yet, so a member can delete it. Once the visit is decided again, it is.
  await send(m, v, wavFile()); let extra = taken(v)[2]!; expect(marks(v)).toEqual([1, 1, 1, 0]); await m.ok("DELETE", `/api/recordings/${extra}`);
  await send(m, v, wavFile()); extra = taken(v)[2]!; await m.ok("POST", `/api/visits/${v}/decision`, no); await m.ok("DELETE", `/api/visits/${v}/decision`); await refused(m, `/api/recordings/${extra}`, ask);

  expect(files()).toBe(3); await o.ok("DELETE", `/api/recordings/${a}`); await o.ok("DELETE", `/api/visits/${v}`); expect(files()).toBe(0); expect(lines(o, "visit.deleted")).toHaveLength(1);
});

test("what was found inside needs an owner from the start", async () => {
  const o = await signUp(), m = await join(o), x = await addMachine(o); await visit(m, x, 9, [{}], no);
  const { opening } = await m.ok("POST", `/api/machines/${x.id}/openings`, form({ day: day(8), finding: "bearing", part: "inner", after: "new", note: "Flaked" })), url = `/api/openings/${opening.id}`;
  await refused(m, url, /What was found inside is proof\. Only an owner can take it out\. Ask person\d+\.$/); expect((await m.call("DELETE", `/api/machines/${x.id}`)).status).toBe(403); await o.ok("DELETE", url);
});

test("the refusal names every owner", async () => {
  const o = await signUp(), two = await join(o, "owner"); await join(o);
  expect(askOwner({ id: o.ws })).toBe(`Only an owner can delete it. Ask ${o.email.split("@")[0]} or ${two.email.split("@")[0]}.`);
});

test("an older database gets the marks: decided, taken back, never decided, and a recording added after the call was taken back", async () => {
  const o = await signUp(), s = await shop(o), ids: string[] = [];
  for (const name of ["A", "B", "C"]) { const { machine } = await o.ok("POST", "/api/machines", { customer: "Ridge", name, make: "", serial: "", spindle_id: s.spindle, routine_id: s.routine, every: 90, note: "", started: day(90), reason: "running" }), m = { ...s, id: machine.id }; ids.push(name === "C" ? await startVisit(o, m, 5) : await visit(o, m, 5, [{}], no)); }
  await send(o, ids[2]!, wavFile()); await o.ok("DELETE", `/api/visits/${ids[1]}/decision`); await new Promise((r) => setTimeout(r, 5)); await send(o, ids[1]!, wavFile());
  // The same rows as they were before the marks existed.
  const dir = mkdtempSync(path(tmpdir(), "older-")), to = path(dir, "app.db");
  try {
    await db().backup(to); const old = new Database(to);
    for (const { name } of old.prepare("select name from sqlite_master where type = 'trigger' and sql like '%finished%'").all() as { name: string }[]) old.exec(`drop trigger "${name}"`);
    old.exec("alter table visit drop column finished_at; alter table recording drop column proof_at;");
    const rows = () => ["visit", "recording"].map((t) => (old.prepare(`select * from ${t} order by id`).all() as Record<string, unknown>[]).map(({ finished_at, proof_at, ...r }) => r)), before = rows();
    old.exec(readFileSync("migrations/0102_finished.sql", "utf8")); expect(rows()).toEqual(before);
    const of = (v: string) => [(old.prepare("select finished_at is not null f from visit where id = ?").get(v) as { f: number }).f, ...(old.prepare("select proof_at is not null p from recording where visit_id = ? order by created_at, id").all(v) as { p: number }[]).map((r) => r.p)];
    expect(ids.map(of)).toEqual([[1, 1], [1, 1, 0], [0, 0]]); old.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
