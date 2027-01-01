# Cases worked out by hand before the code

`tests/unit/engine.test.ts` checks the code against these.

**A bearing.** 10 balls of 9 mm on a pitch circle of 40.5 mm, contact angle 0. The ratio is 9 / 40.5 = 0.2222.

| Part | Sum | Hits in one turn |
|---|---|---|
| Outer ring | 10 / 2 x (1 - 0.2222) | 3.889 |
| Inner ring | 10 / 2 x (1 + 0.2222) | 6.111 |
| Ball | 40.5 / 9 x (1 - 0.2222 squared) | 4.278 |
| Cage | (1 - 0.2222) / 2 | 0.389 |

The outer and inner ring always add up to the number of balls: 3.889 + 6.111 = 10. At 6,000 rpm the shaft turns 100 times a second, so the inner ring would be hit 611 times a second.

**A pure shake.** 3 m/s2 at its peak, 100 times a second. As speed the peak is 3 / (2 x pi x 100) = 4.775 mm/s. The usual average (RMS) is that divided by the square root of 2: 3.376 mm/s. The acceleration is 3 / 1.414 = 2.121 m/s2.

**A rise in decibels.** Twice as much is 6.02 dB. 11.5 dB is 10 to the power of 11.5 / 20 = 3.76 times as much.

**Sizes that can't be.** 16 balls of 9 mm on 40.5 mm: neighbours would sit 40.5 x sin(180 / 16) = 7.9 mm apart, less than one ball.
