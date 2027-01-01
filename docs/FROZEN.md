# Frozen before the test: 2027-01-01 02:06 PKT

This note was written before any Saarland signal was opened. Until then only its list of file names and test conditions, its read-me files, its data paper and the names inside the archive had been read.

## The rule

The rule is `src/engine/call.ts` with the limits in it, on the sums in `measure.ts`, `bearing.ts` and `fft.ts`.

| Limit | Value | Where it comes from |
| --- | --- | --- |
| Normal spread lent to a short past: slow, shaft, middle, high, knock | 3, 5, 2.5, 2.5, 1 dB | Spread between seven bearings fitted in turn to the Turin rig (3.3, 4.8, 2.9, 2.4, 1.5 dB) |
| Least rise that counts | 6 dB, knock 3 dB | A doubling. From day to day on one mounting the Turin rig moved by less than 1 dB |
| Chance held for each of the five levels | 1 in 200 | So that the five together stay near 1 in 40 for one step |
| Clear bearing pattern | average 10 dB, two lines of 10 dB or more | Good Turin and Madrid recordings mostly stay under it |
| Pattern strong enough without a past | 12 dB | Same recordings |
| New pattern | 4 dB more than the usual past, and above every one of them | Same recordings |
| Look inside soon | a clear new pattern **and** a rise in the middle, high or knock level, in both recordings | Decided beforehand |

## The test

- Data: Schnur and others, Saarland University, https://doi.org/10.5281/zenodo.15376390, CC BY 4.0. Three cylindrical roller bearings, first good, then with damage made by hand on the inner ring.
- Files: the 288 in `bench/saarland-files.json`: speeds 700 and 960 rpm, outside load level 2 and no outside load, every run and housing.
- One visit is one mounting with two steps, 700 and 960 rpm. The two recordings of a step are seconds 0 to 10 and 10 to 20 of the same file, so they are **not** independent.
- "Position" in this data is another bearing housing. We don't compare across sensor places, so the past is the same bearing in the same housing.
  - A damaged mounting is compared with the three good ones in that housing.
  - A good mounting is compared with the two other good ones. In the product two captures are too few to say fine. Here the least is set to two, because the data has no more. With two, the allowance is wider, so false alarms may look a little rarer than with three.
- As a second, harder view: past from run 1 across all four housings, tested on runs 2 and 3. The product would refuse this comparison.
- Direction Z is the one we score. X and Y are printed too. Both loads are printed, with outside load first.
- Order of reading: false alarms first, then what was found. For each bearing by itself. No percentages.
- No recording is left out for its fitting errors. The authors mark some couplings as fitted off centre.
- Two simple rules beside it: overall speed level from 10 to 1,000 Hz above a fixed 1.8 mm/s in both recordings, and overall level more than double the usual past in both recordings. The files may be in m/s2 or in g. That matters only to the fixed limit, so it is printed for both.
- The script is `bench/saarland.ts`. It is run once for the score.

## What it can't show

- Three bearings are three bearings, however often they were fitted again.
- These are rig bearings at slow speed with damage made by hand. They are not worn machine-tool spindles.
- All damaged recordings were made on other days than the good ones, so part of a find may be the day.

## Checksums (SHA-256)

```
dd4d4661b7e1b49ab033f611fb257b94b0d7cc1975045cbdcec74b5d1ac0e83a  src/engine/fft.ts
3d75884bf926d349cfb37c8968212a18446da540c5a342b74c198ea582320007  src/engine/bearing.ts
5410cb1f94ba8827ad80dc7315097657a3ea09fa82d9973528f15da084dc49a8  src/engine/measure.ts
c9cda2c53aed6d5c3d81b23f32059c5ac3fd58ff0271dc77fc64feac184a027e  src/engine/call.ts
3742910b0acd95f3dfdd57efce8f1d06daa373a242b6efd2e3094dc8e0d90f72  bench/saarland.ts
8927064a8213981ab1b1c175c33afb5f8da4910062f97e6670256cc574a13fc0  bench/saarland-files.json
```
