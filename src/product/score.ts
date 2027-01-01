/** The one run of the frozen rule on recordings it had never seen. Every figure is copied from bench/saarland-results.md; a test checks that. */
export const score = {
  short: "We froze the rule, then ran it once on three laboratory bearings that it had never seen, each fitted many times. With load on the bearing, good fittings were called Watch 4, 0 and 3 times out of 12, and never Look inside soon. With a damaged inner ring, 12, 10 and 8 of 12 were flagged, mostly as Watch. With no outside load it missed more than half.",
  long: [
    "The rule and its limits were frozen with a checksum before we opened these recordings, and run once. A laboratory took three roller bearings, fitted each one many times, then cut a groove about 2 mm wide into the inner ring and did it again. The shaft turned at 700 and 960 rpm.",
    "Two simple rules stand beside it. A fixed limit of 1.8 mm/s found nothing. That says little, because this small, slow rig never shook that much. A rule that waits for the level to double found one fitting of one bearing, with one false alarm in all.",
    "On a first visit, with no past at all, a strong pattern was shown in 24 of 36 damaged fittings with load, and in 5 of 36 good ones.",
  ],
  caption: "Each line is one bearing, fitted 12 times good and 12 times damaged",
  head: ["Bearing", "Good, but called Watch", "Good, but called Look inside soon", "Damaged, called Look inside soon", "Damaged, called Watch", "Damaged, called Fine", "Level doubled: good / damaged"],
  rows: [
    ["1, with load", "4 of 12", "0 of 12", "4 of 12", "8 of 12", "0 of 12", "0 / 1 of 12"],
    ["2, with load", "0 of 12", "0 of 12", "2 of 12", "8 of 12", "2 of 12", "0 / 0 of 12"],
    ["3, with load", "3 of 12", "0 of 12", "0 of 12", "8 of 12", "4 of 12", "0 / 0 of 12"],
    ["1, no outside load", "1 of 12", "0 of 12", "4 of 12", "6 of 12", "2 of 12", "0 / 0 of 12"],
    ["2, no outside load", "1 of 12", "0 of 12", "0 of 12", "4 of 12", "8 of 12", "0 / 0 of 12"],
    ["3, no outside load", "0 of 12", "0 of 12", "0 of 12", "2 of 12", "10 of 12", "1 / 0 of 12"],
  ],
  weak: [
    "Three bearings are three bearings, however often they were fitted again.",
    "They are laboratory bearings with a groove cut by hand, not worn machine tool spindles. Real wear can sound different.",
    "Only the inner ring was damaged. Outer rings, balls and cages weren't tested.",
    "700 and 960 rpm is slow for a spindle.",
    "All damaged recordings were made on other days than the good ones, so part of what was found may be the day.",
    "A good fitting had only two others to compare with. In Whirbook it takes three before anything is called Fine.",
    "The two recordings of a visit were two halves of one longer recording, so the second check is weaker than it is in the field.",
    "We chose one sensor direction beforehand. In the other two directions one good fitting was called Look inside soon, out of 144 calls on good fittings.",
  ],
};
