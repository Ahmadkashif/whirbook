# Status of Whirbook, 2027-01-01

Version 0.1.0. From a clean copy: 137 engine and API tests and 16 browser tests pass, `npm audit` finds nothing, a backup restores with the same rows, and the Docker image starts and opens the sample. All criteria below are met. What is not proven is whether it finds worn spindles in real machines.

| # | Criterion | State | Proof |
|---|---|---|---|
| 1 | Filled, marked sample in one click | passed | `journey.spec.ts`, "the sample is full" opens every screen |
| 2 | The picture on the home page comes from the same rule | passed | `bench/sample.ts` writes it. `journey.spec.ts`, "the home page's picture and bearing tool" |
| 3 | A fixed past, named by a person, new after a teardown | passed | `whirbook.test.ts`, "the past doesn't roll" and "it stands beside the last call" |
| 4 | A strong pattern on the first day is shown | passed | `engine.test.ts`, `whirbook.test.ts`, "a bearing that is bad on the first day" |
| 5 | Another speed, sensor, spot or sampling gives no grade, and says why | passed | `engine.test.ts`. `whirbook.test.ts`, "another sensor" and "another routine" |
| 6 | "Look inside soon" needs two recordings, a new pattern and a rise. "Fine" needs three good recordings | passed | `engine.test.ts`, `whirbook.test.ts` |
| 7 | The number of recordings and the allowed chance are shown | passed | `journey.spec.ts`, "a new firm" |
| 8 | Sizes that can't be are refused, and wrong ones never turn a rise into "Fine" | passed | `whirbook.test.ts`, "wrong bearing sizes" and "bearing sizes that can't be" |
| 9 | Clipped, short, broken and repeated files are refused | passed | `engine.test.ts`. `whirbook.test.ts`, "the same file". `journey.spec.ts`, "a CSV with two channels" |
| 10 | A person decides, both calls are kept, a decided call stays | passed | `whirbook.test.ts`, "a different call needs a reason" and "a decided call doesn't change" |
| 11 | What was found stands beside the call and is counted | passed | `whirbook.test.ts`, "the count comes from the firm's own openings" |
| 12 | Frozen rule, scored once, false alarms first, for each bearing | passed | `docs/FROZEN.md`, `bench/saarland-results.md`, README. `score.test.ts` checks the published figures |
| 13 | Workspaces are kept apart, and a link shows one visit | passed | `isolation.test.ts`, `share.test.ts` |
| 14 | Plan limits, no pretend payments | passed | `plans.test.ts` |
| 15 | WCAG 2.1 AA checks, 360 pixels | passed | axe on every page in `journey.spec.ts`, which also checks that no two names above a chart overlap |
| 16 | "Today" is the firm's own day | passed | `today.test.ts`, with the clock fixed at 01:00 UTC for New York and Los Angeles, and at 01:00 and 20:00 UTC for Tokyo. With the UTC day put back, 9 of its 11 tests fail. `zone.test.ts` covers the setting. `journey.spec.ts` runs with the browser in Honolulu |
| 17 | Proof behind a call stays | passed | `finished.test.ts`: a member is refused for a visit, its recordings and a finding, also after the call is taken back, and reads the owners' names. An owner can delete them. It also upgrades an older database. With the guard taken out, 2 of its 5 tests fail. `journey.spec.ts` checks the words and buttons for both roles |

## What the owner needs to do, most important first
1. **Find one or two spindle shops that will record each spindle before they open it.** We found no open recordings of worn machine tool spindles, so nobody knows yet how often the call is right on a real one.
2. **Ask service firms whether they would pay.** We found no proof that they do.
3. Have a lawyer review the privacy and terms pages, above all the limits of responsibility. Both are drafts.
4. Set `CONTACT_EMAIL` and the mail server. Until then, messages wait in the outbox (`npm run outbox`).
5. Add the Stripe keys, choose hosting with room for recordings, and run a trademark search on the name.

## Website
Lighthouse on the home, pricing, how and sign-up pages of the production build: performance 97 to 100 on a phone and 100 on a laptop. Accessibility, best practices and search are 100. The phone score moves with the load on the computer that measures it. Three more readings of the pricing and sign-up pages, on a busy computer, gave 84, 89, 91, 97, 98 and 99. The home page loads 243 KB or less.

## Changes to the shared base
- Each workspace has its own time zone (`src/server/zone.ts`, `migrations/0004_zone.sql`), and the export file is named by its day.
- `tests/api/isolation.test.ts` used example notes. It now uses machines. Nothing else changed in that file.

## Known limits
- The test shows that the rule finds a grooved bearing on a laboratory rig. It doesn't show that it finds a worn spindle.
- With load on the bearing, two of the three test bearings raised false alarms: 4 and 3 of 12 good fittings were called Watch. With no outside load, 20 of 36 damaged fittings were called Fine.
- The part that the program names is a guide. On the rigs used for setting the limits it was often wrong.
- Only inner ring damage was in the test. Outer rings, balls and cages were tested only on made-up recordings and, for rollers, while setting the limits.
- Similar spindles are shown beside the call. We had no real data to test that, so it never decides.
- It reads CSV and WAV files. We tried no files from a real maker's sensor app.
- The sample's recordings are made up by a simple formula. They show how the pages work, not how a spindle sounds.
- Most market figures come from search summaries, and `docs/MARKET.md` says which.
- One set of open recordings that might help was closed to programs, so we didn't use it.
- The name had a web search, not a trademark search.
- Stripe and email were tested with stand-ins, not real accounts.
