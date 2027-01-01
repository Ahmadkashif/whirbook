import Stripe from "stripe";
import { afterEach, expect, test } from "vitest";
import { db } from "@/server/db";
import { saveFile } from "@/server/files";
import { standing, stripeWebhook } from "@/server/plans";
import { signUp, upload } from "./helpers";
import { machineBody, shop } from "./shop";

const keys = { STRIPE_SECRET_KEY: "sk_test_made_up", STRIPE_WEBHOOK_SECRET: "whsec_made_up", STRIPE_PRICE_VAN: "price_van", STRIPE_PRICE_CREW: "price_crew", STRIPE_PRICE_REGION: "price_region" };
const billing = () => Object.assign(process.env, keys);
afterEach(() => { for (const k of Object.keys(keys)) delete process.env[k]; });
const end = (ws: string) => db().prepare("update workspace set trial_ends_at = '2020-01-01' where id = ?").run(ws);

let n = 0;
/** A signed event, as Stripe would send it. `now` is what Stripe says when asked. */
async function event(ws: string, now: { id?: string; status: string; price?: string }, id = `evt_${++n}`) {
  const sub = { id: now.id ?? "sub_1", status: now.status, customer: `cus_${ws}`, metadata: { workspace: ws }, items: { data: [{ price: { id: now.price ?? "price_crew" } }] } };
  const body = JSON.stringify({ id, object: "event", type: "customer.subscription.updated", data: { object: sub } });
  const signature = await new Stripe(keys.STRIPE_SECRET_KEY).webhooks.generateTestHeaderStringAsync({ payload: body, secret: keys.STRIPE_WEBHOOK_SECRET });
  await stripeWebhook(body, signature, async () => sub as unknown as Stripe.Response<Stripe.Subscription>);
}

test("without Stripe keys the trial goes on and nothing can be bought", async () => {
  const p = await signUp();
  end(p.ws);
  expect(standing(p.ws)).toMatchObject({ state: "trial", canWrite: true, billing: false });
  expect((await p.post("/api/billing/checkout", { plan: "van" })).status).toBe(409);
});

test("after the trial you can read and export but not change", async () => {
  billing();
  const p = await signUp();
  const s = await shop(p);
  await p.ok("POST", "/api/machines", machineBody(s, "Before"));
  end(p.ws);
  expect((await p.post("/api/machines", machineBody(s, "After"))).status).toBe(402);
  expect((await p.ok("GET", "/api/machines")).machines).toHaveLength(1);
  expect((await p.get("/api/workspace/export")).status).toBe(200);
});

test("a paid plan starts, changes and ends with Stripe's events", async () => {
  billing();
  const p = await signUp();
  end(p.ws);
  await event(p.ws, { status: "active", price: "price_van" });
  expect(standing(p.ws)).toMatchObject({ state: "paid", plan: { id: "van" } });
  await event(p.ws, { status: "active", price: "price_crew" });
  expect(standing(p.ws).plan.id).toBe("crew");
  await event(p.ws, { id: "sub_older", status: "canceled" });
  expect(standing(p.ws).state).toBe("paid");
  await event(p.ws, { status: "canceled" });
  expect(standing(p.ws).state).toBe("ended");
  db().prepare("update workspace set stripe_subscription = null where id = ?").run(p.ws);
});

test("an unsigned event is refused and a repeated one does nothing", async () => {
  billing();
  const p = await signUp();
  expect((await p.post("/api/billing/webhook", { id: "evt_fake", type: "customer.subscription.updated" })).status).toBe(400);
  await event(p.ws, { status: "active" }, "evt_same");
  await event(p.ws, { status: "canceled" }, "evt_same");
  expect(standing(p.ws).state).toBe("paid");
});

test("plan limits hold for members, storage and the product's own things", async () => {
  const p = await signUp();
  const s = await shop(p);
  for (let i = 0; i < 20; i++) await p.ok("POST", "/api/machines", machineBody(s, `M${i}`));
  const { machines } = await p.ok("GET", "/api/machines"), full = async () => (await p.post("/api/machines", machineBody(s, "One too many"))).status;
  expect(await full()).toBe(402);
  await p.ok("PATCH", `/api/machines/${machines[0].id}`, { retired: true });
  expect(await full()).toBe(200);
  expect((await p.call("PATCH", `/api/machines/${machines[0].id}`, { retired: false })).status).toBe(402);
  for (let i = 0; i < 9; i++) await p.ok("POST", "/api/auth/organization/invite-member", { email: `many${i}@example.com`, role: "member" });
  const res = await p.post("/api/auth/organization/invite-member", { email: "many10@example.com", role: "member" });
  expect([res.status, (await res.json()).message]).toEqual([403, expect.stringContaining("allows 10 members")]);
  const f = await saveFile(p.ws, null, { name: "a.csv", bytes: Buffer.from("a,b") });
  db().prepare("update file set bytes = 5100000000 where id = ?").run(f.id);
  expect((await p.post("/api/files", upload("b.csv", "a,b"))).status).toBe(402);
});
