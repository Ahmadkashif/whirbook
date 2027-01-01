import { expect, type Page, test } from "@playwright/test";
import { orders } from "../../src/engine/bearing";
import { DIRECTIONS, FINDINGS, GRADES, KINDS, PLACES } from "../../src/product/types";
import { FRONT, type Shot, wav } from "../../src/product/story";
import { addDays } from "../../src/product/words";

/** The browser says it is in Honolulu, so for ten hours of every day the firm's day is not the server's. */
const HERE = "Pacific/Honolulu";
test.use({ timezoneId: HERE });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: HERE });
import { checkMarks, checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

const errorsOn = (page: Page) => { const all: string[] = []; page.on("pageerror", (e) => all.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/status of 4\d\d/.test(m.text())) all.push(m.text()); }); return all; };
const sample = async (page: Page) => { await page.goto("/"); await page.getByRole("button", { name: "Open the sample workshop" }).first().click(); await page.waitForURL("**/app"); };
const saved = async (page: Page, act: () => Promise<unknown>) => { await Promise.all([page.waitForEvent("load"), act()]); await page.waitForLoadState("networkidle"); };
const gets = async (page: Page, act: () => Promise<unknown>, ends: RegExp) => { const got = page.waitForEvent("download", { timeout: 30_000 }); await act(); expect((await got).suggestedFilename()).toMatch(ends); };
const fold = (page: Page, title: string | RegExp) => page.locator("summary").filter({ hasText: title }).click();
/** Opens a fold only when its first field is hidden. */
const unfold = async (page: Page, title: string, field: string) => { if (!(await page.getByLabel(field).isVisible())) await fold(page, title); };
let seed = 90_000;
const take = (shot: Partial<Shot> = {}) => { const s = { step: 0, seed: ++seed + Math.floor(Math.random() * 1e6), ...shot } as Shot; return { name: `take-${s.seed}.wav`, mimeType: "audio/wav", buffer: Buffer.from(wav(s)) }; };
const machine = async (page: Page, name: string) => { await page.goto("/app"); await page.getByRole("link", { name, exact: true }).click(); await page.waitForURL(/\/machines\/(?!new)/); };

/** Fills an empty book as a new firm would: sensor, routine, spindle, machine. */
async function setUp(page: Page, name = "VMC 1") {
  await page.goto("/app/routines"); await unfold(page, "Add a sensor", "Name of the sensor"); await page.getByLabel("Name of the sensor").fill("Stick 7"); await page.getByLabel("What its files hold").selectOption("wav"); await page.getByLabel("How many g is full scale").fill("50"); await page.getByLabel("How it is held on").fill("magnet"); await saved(page, () => page.getByRole("button", { name: "Add this sensor" }).click());
  await unfold(page, "Add a routine", "Name of the routine"); await page.getByRole("button", { name: "Take out step 2" }).click(); await page.getByLabel("Name of the routine").fill("Warm, 3,000 rpm"); await page.getByLabel("Exact spot").first().fill("12 o'clock"); await page.getByLabel("Speed, rpm").first().fill("3000"); await page.getByLabel("Seconds").first().fill("5");
  await saved(page, () => page.getByRole("button", { name: "Add this routine" }).click());
  await page.goto("/app/spindles/new"); await page.getByLabel("Spindle maker").fill("Larch"); await page.getByLabel("Model", { exact: true }).fill("LS-40");
  const front = page.locator("fieldset.sizes").first(); for (const [l, v] of [["Balls or rollers", 9], ["Their diameter, mm", FRONT.rollerMm], ["Pitch diameter, mm", FRONT.pitchMm], ["Contact angle, degrees", 95]] as const) await front.getByLabel(l).fill(String(v));
  await expect(front.locator(".bad")).toBeVisible(); await front.getByLabel("Contact angle, degrees").fill("15"); await front.getByLabel("Balls or rollers").fill("19"); await expect(front.locator(".worked")).toContainText(`${orders(FRONT).inner.toFixed(2)} a turn`); await checkPage(page);
  await page.getByRole("button", { name: "Add this spindle" }).click(); await page.waitForURL("**/app/spindles"); await expect(page.getByRole("heading", { name: "Larch LS-40" })).toBeVisible();
  await page.goto("/app/machines/new"); await page.getByLabel("Customer").fill("Ridgeway"); await page.getByLabel("Machine, as they call it").fill(name); await page.getByLabel("Your book starts on").fill(addDays(today(), -400)); await checkPage(page);
  await page.getByRole("button", { name: "Add this machine" }).click(); await page.waitForURL(/\/machines\/(?!new)/);
}
/** One visit from the machine's page to a saved call. */
async function visit(page: Page, ago: number, shots: Partial<Shot>[], want: string, then?: () => Promise<unknown>) {
  await fold(page, "New visit"); await page.getByLabel("Day", { exact: true }).fill(addDays(today(), -ago)); await page.getByRole("button", { name: "Start the visit" }).click(); await page.waitForURL("**/visits/**");
  await page.getByLabel("Add recordings").setInputFiles(shots.map((s) => take(s))); await expect(page.locator(".files li")).toHaveCount(shots.length, { timeout: 30_000 });
  await expect(page.locator(".ours")).toContainText(want); await then?.();
  await saved(page, () => page.getByRole("button", { name: "Save my call" }).click()); await expect(page.locator(".verdict")).toBeVisible();
}
const back = async (page: Page) => { await page.locator(".crumb a").click(); await page.waitForURL(/\/machines\/(?!new)/); };
test.beforeEach(async ({ context }, info) => { await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` }); });

test("a new firm goes from an empty book to a finding inside the spindle", async ({ page }) => {
  test.setTimeout(300_000); const errors = errorsOn(page); await signUp(page); await expect(page.getByRole("heading", { name: "Start your book" })).toBeVisible(); await checkPage(page); await setUp(page); await checkPage(page);
  for (const ago of [90, 60, 30]) { await visit(page, ago, [{}], "Not enough past yet"); await back(page); }
  await expect(page.getByText("3 good visits in the past")).toBeVisible();
  await visit(page, 2, [{ hit: 26, part: "inner" }, { hit: 26, part: "inner" }], "Look inside soon", async () => { await expect(page.locator(".proof")).toContainText("damaged inner ring"); await expect(page.locator(".proof")).toContainText("Compared with 3 good recordings"); await checkPage(page); });
  await expect(page.locator(".verdict")).toContainText("Look inside soon"); await checkPage(page); await gets(page, () => page.getByRole("link", { name: "Download the report" }).click(), /\.pdf$/);
  // The latest call can be taken back, and changed with a reason.
  await page.getByRole("button", { name: "Take the call back" }).click(); await saved(page, () => page.getByRole("button", { name: /^Yes/ }).click()); await page.getByRole("radio", { name: GRADES.watch }).check(); await expect(page.getByLabel("Why you see it another way")).toHaveAttribute("required", ""); await page.getByLabel("Why you see it another way").fill("Customer changes the spindle next week anyway."); await saved(page, () => page.getByRole("button", { name: "Save my call" }).click()); await expect(page.locator(".verdict")).toContainText('The program said "Look inside soon".');
  await back(page); await page.getByRole("radio", { name: /.+/ }).first().check({ force: true }); await expect(page.locator(".said")).toContainText("first recording of this spindle"); await checkPage(page);
  await fold(page, "Write down what was found"); await page.getByLabel("Which part").selectOption("inner"); await page.getByLabel("What you saw").fill("Flaked all round."); await page.getByLabel("Photo, if you took one").setInputFiles({ name: "ring.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") }); await saved(page, () => page.getByRole("button", { name: "Save what was found" }).click());
  await expect(page.locator(".insides")).toContainText("bearing damage, inner ring"); await expect(page.getByRole("link", { name: "Photo" })).toBeVisible(); await expect(page.getByText("0 good visits in the past")).toBeVisible(); await checkPage(page);
  await page.goto("/app/found"); await expect(page.locator(".tallies")).toContainText("Of 1 spindle opened after a call like this, 1 had bearing damage"); await gets(page, () => page.getByRole("link", { name: "Download as a table" }).click(), /\.csv$/); await checkPage(page); await page.goto("/app/history"); await expect(page.locator(".log")).toContainText("(program: Look inside soon, person: Watch)"); await checkPage(page);
  // Taking the finding out brings the past back.
  await machine(page, "VMC 1"); await page.locator(".insides").getByRole("button", { name: "Take out" }).click(); await saved(page, () => page.getByRole("button", { name: /^Yes/ }).click()); await expect(page.getByText("3 good visits in the past")).toBeVisible();
  await saved(page, async () => { await page.getByRole("button", { name: "Put out of use" }).click(); }); await expect(page.getByText("This machine is out of use.")).toBeVisible(); await saved(page, () => page.getByRole("button", { name: "Put it back" }).click()); await page.getByRole("button", { name: "Delete", exact: true }).click(); await page.getByRole("button", { name: /^Yes/ }).click(); await page.waitForURL("**/app"); await expect(page.getByText("Start your book")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a CSV with two channels and no rate asks two questions, and a cut-off file is sent back", async ({ page }) => {
  test.setTimeout(120_000); await signUp(page); await setUp(page); await page.goto("/app/routines"); await fold(page, "Add a sensor"); await page.getByLabel("Name of the sensor").fill("Logger"); await saved(page, () => page.getByRole("button", { name: "Add this sensor" }).click());
  await machine(page, "VMC 1"); await fold(page, "New visit"); await page.getByLabel("Sensor", { exact: true }).selectOption({ label: "Logger" }); await page.getByRole("button", { name: "Start the visit" }).click(); await page.waitForURL("**/visits/**");
  const x = new Int16Array(take().buffer.buffer.slice(0)).slice(100, 128_100), rows = (cut: number) => Buffer.from(`side,top\n${Array.from(x, (v, i) => `${(i % 7) / 100},${(Math.max(-cut, Math.min(cut, v)) / 650).toFixed(5)}`).join("\n")}`);
  await page.getByLabel("Add recordings").setInputFiles({ name: "cut.csv", mimeType: "text/csv", buffer: rows(150) }); await page.getByLabel("Which column is this sensor?").selectOption("top"); await page.getByLabel("Samples a second").fill("25600"); await checkPage(page); await page.getByRole("button", { name: "Use this" }).click(); await expect(page.locator(".recorder [role=alert]").filter({ hasText: "cut.csv" })).toContainText("cut off");
  await page.getByLabel("Add recordings").setInputFiles({ name: "two.csv", mimeType: "text/csv", buffer: rows(1e9) }); await page.getByLabel("Which column is this sensor?").selectOption("top"); await page.getByLabel("Samples a second").fill("25600"); await page.getByRole("button", { name: "Use this" }).click(); await expect(page.locator(".files li")).toHaveCount(1); await expect(page.locator(".files")).toContainText("top");
  await page.locator(".files").getByRole("button", { name: "Delete" }).click(); await saved(page, () => page.getByRole("button", { name: /^Yes/ }).click()); await expect(page.locator(".files li")).toHaveCount(0); await page.getByRole("button", { name: "Delete this visit" }).click(); await page.getByRole("button", { name: /^Yes/ }).click(); await page.waitForURL(/\/machines\/(?!new)/);
});

test("the sample is full, its open visit can be decided and shared, and the customer answers", async ({ page, browser }) => {
  test.setTimeout(300_000); const errors = errorsOn(page); await sample(page); await page.goto("/app/settings"); await expect(page.getByRole("combobox", { name: "Time zone" })).toHaveValue(HERE); await page.goto("/app"); await expect(page.locator(".racks li")).toHaveCount(10); await expect(page.locator(".tally")).toContainText("Of 4 spindles opened"); await checkPage(page);
  for (const [name, n] of [["Waiting for your call", 3], ["Visit due", 1]] as const) { await page.getByRole("link", { name: new RegExp(name) }).click(); await expect(page.locator(".racks li").first()).toBeVisible(); if (n === 3) await expect(page.locator(".racks li")).toHaveCount(3); await checkPage(page); }
  await page.goto("/app"); await page.getByRole("searchbox").fill("oxbow"); await page.getByRole("button", { name: "Find" }).click(); await expect(page.locator(".racks li")).toHaveCount(3);
  for (const p of ["spindles", "routines", "found", "history", "settings", "machines/new", "spindles/new"]) { await page.goto(`/app/${p}`); await checkPage(page); }
  await page.goto("/app/spindles"); await page.getByRole("link", { name: /^Change/ }).first().click(); await page.waitForURL("**/spindles/**"); await checkPage(page);
  for (const name of ["Router 5", "Lathe 1", "HMC 1"]) { await machine(page, name); await expect(page.locator(".ridges svg")).toBeVisible(); await checkPage(page); }
  await machine(page, "Lathe 1"); await page.getByRole("navigation", { name: "Times of this spindle" }).getByRole("link").first().click(); await expect(page.getByRole("heading", { name: "An earlier time" })).toBeVisible(); await page.getByRole("navigation", { name: "Steps of the routine" }).getByRole("link").nth(1).click(); await expect(page.locator(".ridges svg")).toBeVisible();
  await machine(page, "HMC 1"); await page.getByRole("link", { name: /^Finish the visit/ }).click(); await page.waitForURL("**/visits/**"); await expect(page.locator(".ours")).toContainText(GRADES.cannot); await expect(page.locator(".proof").first()).toContainText("This one was taken with"); await checkPage(page);
  await machine(page, "VMC 2"); await page.getByRole("link", { name: /^Finish the visit/ }).click(); await page.waitForURL("**/visits/**"); await fold(page, "Made-up recordings to try"); await gets(page, () => page.getByRole("link", { name: "Rear bearing, first" }).click(), /\.wav$/); await checkPage(page);
  await page.getByLabel("Reason, for the report").fill("Both recordings show it."); await saved(page, () => page.getByRole("button", { name: "Save my call" }).click()); await expect(page.locator(".verdict")).toContainText("Look inside soon"); await fold(page, "Send the customer a link"); await page.getByRole("button", { name: "Make a link" }).click(); await expect(page.locator("[data-part=share] code")).toBeVisible(); await checkPage(page);
  const url = (await page.locator("[data-part=share] code").textContent())!, other = await browser.newContext({ viewport: page.viewportSize() }), theirs = await other.newPage(); await quietLink(theirs.request, url); await theirs.goto(url); await expect(theirs.locator("main")).toContainText("Both recordings show it."); await checkPage(theirs); await theirs.getByRole("button", { name: "Mark as read" }).click(); await expect(theirs.getByText("You marked this report as read.")).toBeVisible(); await theirs.getByRole("button", { name: "Ask for a call" }).click(); await expect(theirs.getByText("You asked for a call about this report.")).toBeVisible(); await other.close();
  await page.goto("/app"); await expect(page.locator(".racks li", { hasText: "VMC 2" })).toContainText("Customer asks for a call"); expect(errors).toEqual([]);
});

test("every choice offered can be saved", async ({ page }) => {
  test.setTimeout(300_000); await signUp(page); await page.goto("/app/routines");
  for (const [kind, words] of Object.entries(KINDS)) { await unfold(page, "Add a sensor", "Name of the sensor"); await page.getByLabel("Name of the sensor").fill(`S ${kind}`); await page.getByLabel("What its files hold").selectOption(kind); const f = page.getByLabel(/^Millivolts|^How many g/); if (await f.count()) await f.fill("100"); await saved(page, () => page.getByRole("button", { name: "Add this sensor" }).click()); await expect(page.locator(".kit").last()).toContainText(words); }
  await page.getByLabel("Name of the routine").fill("All ways"); const n = Object.keys(DIRECTIONS).length; for (let i = 1; i < n; i++) await page.getByRole("button", { name: "Add a step" }).click(); for (const [i, d] of Object.keys(DIRECTIONS).entries()) await page.getByLabel("Pointing").nth(i).selectOption(d); await page.getByLabel("Sensor at the").nth(1).selectOption("rear"); await page.getByRole("button", { name: "Add a step" }).click(); await page.getByRole("button", { name: `Take out step ${n + 1}` }).click();
  await saved(page, () => page.getByRole("button", { name: "Add this routine" }).click()); for (const w of [...Object.values(DIRECTIONS), ...Object.values(PLACES)]) await expect(page.locator(".kit").first()).toContainText(w);
  await saved(page, () => page.locator(".kit").first().getByRole("button", { name: "Put out of use" }).click()); await saved(page, () => page.locator(".kit").first().getByRole("button", { name: "Put back" }).click()); await page.locator(".kit").first().getByRole("button", { name: "Delete" }).click(); await saved(page, () => page.getByRole("button", { name: /^Yes/ }).click()); await expect(page.getByText("All ways")).toHaveCount(0);
  await page.goto("/app/routines"); await page.locator(".kit li", { hasText: "S wav" }).getByRole("button", { name: "Delete" }).click(); await saved(page, () => page.getByRole("button", { name: /^Yes/ }).click()); await setUp(page);
  for (const [f, words] of Object.entries(FINDINGS)) for (const after of f === "nothing" ? ["opened", "new", "rebuilt"] : ["rebuilt"]) { await fold(page, "Write down what was found"); await page.getByLabel("Found inside").selectOption(f); await page.getByLabel("What runs now").selectOption(after); await saved(page, () => page.getByRole("button", { name: "Save what was found" }).click()); await expect(page.locator(".insides li").first()).toContainText(new RegExp(words, "i")); }
  await fold(page, "Change its details"); await page.getByLabel("Days between visits").fill("45"); await page.locator("section[aria-labelledby=about]").getByLabel("Note", { exact: true }).fill("Runs hot"); await saved(page, () => page.getByRole("button", { name: "Save", exact: true }).click()); await expect(page.locator("main")).toContainText("Runs hot");
});

test("a colleague joins and works, then reset, export and delete", async ({ page, browser }) => {
  test.setTimeout(240_000); const errors = errorsOn(page), email = await signUp(page), guest = newEmail("guest"); await setUp(page);
  await page.goto("/app/settings"); const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(HERE); await zone.selectOption("America/Denver"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Denver"); await zone.selectOption(HERE); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByLabel("Email of the person to invite").fill(guest); await page.getByRole("button", { name: "Invite", exact: true }).click(); await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage(); await theirs.goto(linkIn(lastMail(guest))); await checkPage(theirs); await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password); await theirs.getByRole("button", { name: "Create account and join" }).click(); await theirs.waitForURL("**/app");
  await machine(theirs, "VMC 1"); await visit(theirs, 3, [{}], "Not enough past yet"); await expect(theirs.locator(".verdict")).toContainText("Decided by Guest");
  // A call that is taken back stays proof: a member reads whom to ask, an owner is told what goes.
  await theirs.getByRole("button", { name: "Take the call back" }).click(); await saved(theirs, () => theirs.getByRole("button", { name: /^Yes/ }).click()); await expect(theirs.getByText(/Only an owner can delete them\. Ask /)).toBeVisible(); await expect(theirs.getByText("Kept as proof", { exact: true })).toBeVisible(); await expect(theirs.getByRole("button", { name: /^Delete/ })).toHaveCount(0); await checkPage(theirs);
  await page.goto(theirs.url()); await page.getByRole("button", { name: "Delete this visit" }).click(); await expect(page.getByText("1 recording? A call was made on it")).toBeVisible(); await checkPage(page);
  await back(theirs); await expect(theirs.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0); await theirs.goto("/app/settings"); await expect(theirs.getByText("Hawaii. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0); await other.close();
  await page.goto("/app"); await openMenu(page); await page.getByRole("button", { name: "Sign out" }).click(); await page.waitForURL("**/"); await page.goto("/forgot"); await page.getByLabel("Email").fill(email); await page.getByRole("button", { name: "Send me a link" }).click(); await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email))); await page.getByLabel("New password").fill("a brand new password"); await page.getByRole("button", { name: "Save new password" }).click(); await page.waitForURL("**/sign-in?reset=1"); await signIn(page, email, "a brand new password");
  await page.goto("/app/settings"); await gets(page, () => page.getByRole("link", { name: "Download everything" }).first().click(), /\.zip$/); await page.getByRole("button", { name: "Delete workspace" }).click(); await page.getByRole("button", { name: "Yes, delete workspace" }).click(); await page.waitForURL("**/welcome"); await checkPage(page); expect(errors).toEqual([]);
});

test("the home page's picture and bearing tool do what they say", async ({ page }) => {
  await page.goto("/"); expect(await checkMarks(page)).toBe(2); const said = page.locator(".said"); await expect(said).toContainText("Look inside soon"); await page.getByRole("radio", { name: "First visit" }).check({ force: true }); await expect(said).toContainText("Not enough past yet"); await page.getByRole("radio", { name: "Month 18" }).check({ force: true }); await expect(said).toContainText("Watch");
  const tool = page.locator(".tool"), o = orders({ rollers: 9, rollerMm: 7.94, pitchMm: 38.5, angleDeg: 0 }); for (const [l, v] of [["Balls or rollers", "9"], ["Their diameter, mm", "7,94"], ["Pitch diameter, mm", "38.5"], ["Contact angle, degrees", "0"], ["Speed, rpm", "1800"]] as const) await tool.getByLabel(l).fill(v); for (const k of ["outer", "inner", "roller", "cage"] as const) await expect(tool.locator(".worked")).toContainText(`${(o[k] * 30).toFixed(1)} a second`);
  await tool.getByLabel("Pitch diameter, mm").fill("5"); await expect(tool.locator(".bad")).toBeVisible(); await checkPage(page);
  await page.goto("/pricing"); const n = page.getByLabel("Machines you look after"); for (const [at, plan] of [["15", "Van"], ["16", "Crew"], ["51", "Region"], ["150", "Region"]] as const) { await n.fill(at); await expect(page.locator(".sum")).toContainText(`the ${plan} plan`); }
});

test("menu, contact form and a wrong password", async ({ page }, info) => {
  await page.goto("/"); const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Pricing" });
  if (info.project.name === "phone") { await expect(link).toBeHidden(); expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80); const go = (await page.getByRole("button", { name: "Open the sample workshop" }).first().boundingBox())!; expect(go.y + go.height).toBeLessThan(740); await button.click(); await checkPage(page); await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused(); await button.click(); } else await expect(button).toBeHidden();
  await link.click(); await page.waitForURL("**/pricing");
  await page.goto("/contact"); await page.getByLabel("Your name").fill("Sam"); await page.getByLabel("Email").fill("sam@example.com"); await page.getByLabel("Message").fill("Hello there"); await page.getByRole("button", { name: "Send message" }).click(); await expect(page.getByText("Your message is saved")).toBeVisible();
  await page.goto("/sign-in"); await page.getByLabel("Email").fill("nobody@example.com"); await page.getByLabel("Password").fill("not the password"); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(240_000);
  for (const p of ["/", "/how", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(p); await checkPage(page); }
  await signUp(page); for (const p of ["/app", "/app/spindles", "/app/routines", "/app/found", "/app/machines/new", "/app/history", "/app/settings", "/app/account"]) { await page.goto(p); await checkPage(page); }
});
