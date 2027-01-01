# How the limits were set

The limits in `src/engine/call.ts` were set on two open sets of recordings, and then frozen (`docs/FROZEN.md`). **These figures are not a score.** The limits were chosen while looking at them.

**Turin** (Politecnico di Torino, 10.5281/zenodo.3559553, CC BY 4.0). A fast rig, up to 30,000 rpm. Seven bearings were fitted in turn: one good, three with a damaged inner ring and three with a damaged roller.

| Level | Moves between days on one mounting | Moves between seven bearings |
|---|---|---|
| Slow, 10 to 1,000 Hz | 0.35 dB | 3.27 dB |
| Once each turn | 0.70 dB | 4.76 dB |
| 1 to 5 kHz | 0.47 dB | 2.90 dB |
| Above 5 kHz | 0.59 dB | 2.38 dB |
| Knocking | 0.18 dB | 1.49 dB |

The spread lent to a short past is close to the last column, because a refit in the field is nearer to that than to one mounting.

| Bearing, under load | Visits | Look inside soon | Watch |
|---|---|---|---|
| Good | 68, all loads | 0 | 2 |
| Inner ring, large damage | 48 | 4 | 13 |
| Roller, large damage | 48 | 11 | 13 |
| Roller, small damage | 48 | 3 | 15 |

The other three bearings were mostly called Fine. So was nearly all damage with no load on the bearing. The part that the program named was often wrong.

**Madrid** (Soto-Ocampo and others, 10.5281/zenodo.3898942, CC BY 4.0). A slow rig, 200 to 500 rpm. Of 18 visits for each damaged bearing, 9 to 16 were called Watch and none Look inside soon. No good visit was flagged on its first day. Refitting a bearing moved the levels as much as the damage did, so part of what was found may be the refit.

The speed of the shaft was found by itself in 99% of the Turin recordings and 1% of the Madrid ones. At slow speeds the speed in the routine is used.
