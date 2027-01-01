# Whirbook

Whirbook is for firms that service machine tools. An engineer records a spindle for ten seconds on each visit. Whirbook compares it with that spindle's own good past, and gives a call with the evidence: fine, watch, or look inside soon. The engineer decides. When the spindle is opened, what was found stands beside the call.

It never says that a machine is safe to run, or when it will fail.

![The home page](docs/screenshots/home-laptop.png)

## Run it

You need Node 24 or newer.

```sh
npm ci
npm run dev        # http://127.0.0.1:5248
```

Choose "Open the sample workshop" on the home page. It needs no account. The database and files go into `./data`.

Or with Docker:

```sh
docker compose up --build
```

| Command | What it does |
|---|---|
| `npm test` | Engine and API tests |
| `PW_CHANNEL=chrome npm run test:e2e` | Builds, then walks the full journey in Chrome at laptop and phone sizes |
| `npm run typecheck` | Types |
| `npm run seed` | Makes a sample workspace with its own sign-in |
| `npm run outbox` | Shows emails that were not sent because no mail server is set |
| `npm run backup` | Copies the database and files to a new folder |
| `node bench/sample.ts` | Makes and measures the made-up recordings behind the sample again |
| `node bench/saarland.ts fetch <folder>` | Fetches the test recordings again. `score` judges them |

`GET /api/health` answers when the database can be used. Migrations run when the server starts.

## Settings

Copy `.env.example` to `.env`. Everything is optional on your own computer. In production you need `APP_URL` with https, `AUTH_SECRET`, `SMTP_URL`, `MAIL_FROM` and `CONTACT_EMAIL`. Payments switch on only when all five Stripe settings are there. Without them people get the free trial and nothing pretends to take money.

## Backup and restore

`npm run backup` is safe while the app runs. To restore, stop the app, move the current `DATA_DIR` aside, put the backup folder in its place, and start the app. Keep `AUTH_SECRET` the same, or everyone has to sign in again.

## How it works

- `src/engine/` has no framework code. `read.ts` reads CSV and WAV files and finds broken recordings, `measure.ts` works out five levels and the bearing patterns, `bearing.ts` holds the geometry, and `call.ts` is the rule with its limits.
- `src/product/` stores machines, visits, calls and findings, and makes the report.
- `src/server/` is the account and workspace code.
- Nothing is trained. The rule is the same for everybody, and the same files always give the same call.
- The past is made of visits that a person named good. It never rolls forward by itself. A teardown, rebuild or new spindle starts a new one.
- "Today" is the day in the firm's own time zone, never the server's. The browser fills the zone in, an owner can change it in Settings, and without one it is New York. A day that is already saved stays when the zone changes.
- Once a visit was decided, it and the recordings it had then are proof. The database marks them, and the mark stays when the call is taken back. Only an owner can delete them, and only an owner can take out what was found inside. A member reads whom to ask.
- Recordings with another speed, sensor, spot, direction or sampling are never compared.

## Measured against the simple way

The limits were set on two other rigs (`docs/TUNING.md`), and the rule was frozen with a checksum before the test recordings were opened (`docs/FROZEN.md`). Then it ran once on open recordings from Saarland University ([10.5281/zenodo.15376390](https://doi.org/10.5281/zenodo.15376390), CC BY 4.0). One visit is one fitting of a bearing, at 700 and 960 rpm. "Good, but called" is a false alarm.

| Bearing | Good, but called Watch | Good, but called Look inside soon | Damaged, called Look inside soon | Damaged, called Watch | Damaged, called Fine | Level doubled: good / damaged |
|---|---|---|---|---|---|---|
| 1, with load | 4 of 12 | 0 of 12 | 4 of 12 | 8 of 12 | 0 of 12 | 0 / 1 of 12 |
| 2, with load | 0 of 12 | 0 of 12 | 2 of 12 | 8 of 12 | 2 of 12 | 0 / 0 of 12 |
| 3, with load | 3 of 12 | 0 of 12 | 0 of 12 | 8 of 12 | 4 of 12 | 0 / 0 of 12 |
| 1, no outside load | 1 of 12 | 0 of 12 | 4 of 12 | 6 of 12 | 2 of 12 | 0 / 0 of 12 |
| 2, no outside load | 1 of 12 | 0 of 12 | 0 of 12 | 4 of 12 | 8 of 12 | 0 / 0 of 12 |
| 3, no outside load | 0 of 12 | 0 of 12 | 0 of 12 | 2 of 12 | 10 of 12 | 1 / 0 of 12 |

**The simple ways.** A fixed limit of 1.8 mm/s raised no false alarm and found nothing. This small, slow rig never shook that much, so beating it says little. "Level doubled" is the last column. Our rule finds much more than either, and pays with more false alarms, all of them Watch.

With no past at all, a strong pattern was shown in 24 of 36 damaged fittings with load, and in 5 of 36 good ones. With no outside load it was 13 and 0.

**This shows that the rule finds a grooved bearing on a rig. It doesn't show that it finds a worn spindle.** We found no open recordings of worn machine tool spindles.

Weak points of the test:

- Three bearings are three bearings, however often they were fitted again.
- They are laboratory bearings with a groove cut by hand, not worn machine tool spindles. Real wear can sound different.
- Only the inner ring was damaged. Outer rings, balls and cages weren't tested.
- 700 and 960 rpm is slow for a spindle.
- All damaged recordings were made on other days than the good ones, so part of what was found may be the day.
- A good fitting had only two others to compare with. In Whirbook it takes three before anything is called Fine.
- The two recordings of a visit were two halves of one longer recording, so the second check is weaker than it is in the field.
- We chose one sensor direction beforehand. In the other two directions one good fitting was called Look inside soon, out of 144 calls on good fittings.

All results, with the other sensor directions and a harder comparison, are in `bench/saarland-results.md`.

## Limits

- It reads files from your own sensor. It doesn't record, and has no link to a sensor or a machine's control.
- A recording under 5,000 samples a second is refused. Use a sensor that takes 10,000 or more; above 20,000 is better, because early damage often shows higher up.
- Damage is often missed at slow speed or with no load on the bearing. The part that the program names is a guide only.
- Without the sizes of the bearing it compares levels only, and can't say "look inside soon".
- Similar spindles are shown beside the call and never decide it. We had no data to test that with.
- It doesn't measure how truly a spindle turns.

See `docs/PRODUCT.md`, `docs/MARKET.md`, `docs/FROZEN.md`, `docs/TUNING.md`, `STATUS.md`, `DATA_LICENSES.md` and `brand/BRAND.md`.

## Licence

AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
