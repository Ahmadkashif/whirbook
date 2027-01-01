import { afterEach, expect, test, vi } from "vitest";
import { type Desk, visits } from "@/product/desk";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { type Person, signUp } from "./helpers";
import { form, machineBody, send, shop, wavFile } from "./shop";

afterEach(() => { vi.useRealTimers(); });
// It is already January 15 in Tokyo, and still January 14 in Chicago. A workspace that moves there keeps the days it saved.
const SAVED = "2027-01-15", TODAY = "2027-01-14", BEFORE = "2027-01-13";
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const move = (p: Person, zone: string) => p.ok("PUT", "/api/workspace/zone", { zone });
const answer = async (r: Response) => [r.status, r.ok ? "" : (await r.json()).error];
const AHEAD = [400, "That day is still to come."], FINE = [200, ""];
const STARTED = [400, `This spindle's time in the machine began on ${SAVED}. Give that day or a later one.`], LAST = [400, `The last visit was on ${SAVED}. Visits are added in order.`], OPENED = [400, "That day is before the last visit or before this spindle was fitted."];
async function start(started: string) {
  at("2027-01-14T20:00:00Z");
  const p = await signUp(); await move(p, "Asia/Tokyo");
  const s = await shop(p), { machine: m } = await p.ok("POST", "/api/machines", machineBody(s, "VMC 1", { started }));
  const visit = (day: string) => p.post(`/api/machines/${m.id}/visits`, { day, sensor_id: s.sensor, note: "" });
  const decide = async (r: Response, seed: number) => { const id = (await r.json()).visit.id as string; expect((await send(p, id, wavFile({ seed }))).ok).toBe(true); await p.ok("POST", `/api/visits/${id}/decision`, { grade: null, reason: "", good: true }); return id; };
  const open = async (day: string) => answer(await p.call("POST", `/api/machines/${m.id}/openings`, form({ day, finding: "bearing", part: "", after: "rebuilt", note: "" })));
  return { p, m, visit, decide, open };
}

test("after a move west, a spindle that was fitted can be visited today", async () => {
  const { p, visit } = await start(SAVED); await move(p, "America/Chicago");
  expect([await answer(await visit(BEFORE)), await answer(await visit(SAVED)), await answer(await visit(TODAY))]).toEqual([STARTED, AHEAD, FINE]);
});

test("after a move west, a machine can be visited again today, and the new visit is the last one", async () => {
  const { p, m, visit, decide } = await start("2027-01-01"), first = await decide(await visit(SAVED), 7001); await move(p, "America/Chicago");
  expect([await answer(await visit(BEFORE)), await answer(await visit(SAVED))]).toEqual([LAST, AHEAD]);
  const second = await decide(await visit(TODAY), 7002), desk = { data: scoped(p.ws) } as Desk;
  expect(visits(desk, m.id).map((v) => [v.id, v.day])).toEqual([[first, SAVED], [second, TODAY]]);
  // The earlier visit is the past of the new one, and not the other way round.
  const sent = (id: string) => JSON.parse((db().prepare("select sent from visit where id = ?").get(id) as { sent: string }).sent).steps[0].pastDays;
  expect([sent(first), sent(second)]).toEqual([[], [SAVED]]);
  const { machines } = await p.ok("GET", "/api/machines"); expect(machines[0]).toMatchObject({ last: TODAY, due: "2027-04-14" });
  // Only the last visit can be taken back.
  expect([(await p.call("DELETE", `/api/visits/${first}/decision`)).status, (await p.call("DELETE", `/api/visits/${second}/decision`)).status]).toEqual([409, 200]);
});

test.each([["the spindle was fitted", false], ["the last visit was", true]])("after a move west, a spindle can be opened today, when %s on the saved day", async (_, visited) => {
  const { p, visit, decide, open } = await start(visited ? "2027-01-01" : SAVED); if (visited) await decide(await visit(SAVED), 7003);
  await move(p, "America/Chicago");
  expect([await open(BEFORE), await open(SAVED), await open(TODAY)]).toEqual([OPENED, AHEAD, FINE]);
});
