// Measures the made-up recordings of the sample once, so that opening a sample is quick. Run it again after a change in the story or the engine.
import { writeFileSync } from "node:fs";
import { chart } from "../src/engine/chart.ts";
import { ENGINE, measure } from "../src/engine/measure.ts";
import { G, readRecording } from "../src/engine/read.ts";
import { judge } from "../src/engine/call.ts";
import { evidence } from "../src/product/words.ts";
import { GRADES } from "../src/product/types.ts";
import { FRONT, STEPS, TALES, FULL, RATE, REAR, type Shot, shots, wav } from "../src/product/story.ts";

const round = <T>(v: T): T => JSON.parse(JSON.stringify(v, (_, x) => (typeof x === "number" ? Number(x.toPrecision(6)) : x)));
export function take(s: Shot, sized: boolean) {
  const x = readRecording(wav(s)).data[0]!.map((n) => n * FULL * G), f = s.step ? REAR : FRONT;
  const m = measure(x, RATE, 3000, sized ? { rollers: f.rollers, rollerMm: f.rollerMm, pitchMm: f.pitchMm, angleDeg: f.angleDeg } : null);
  return round({ m, c: chart(x, RATE, (m.rpmFound ?? 3000) / 60) });
}
if (import.meta.main) {
  const all = Object.fromEntries(shots().map(({ s, sized }) => [s.seed, take(s, sized)]));
  writeFileSync("src/product/sample.json", JSON.stringify({ engine: ENGINE, all }));
  // The picture on the home page: the front bearing of the first machine in the story, judged by the real rule.
  const good: { m: ReturnType<typeof measure> }[] = [], days = TALES[0]!.lives[0]!.days, start = days[0]!.ago;
  const rows = days.map((d, i) => {
    const now = d.shots.filter((x) => x.step === 0).map((x) => all[x.seed]!), call = judge(now.map((x) => x.m), good.map((g) => g.m));
    const words = evidence({ step: STEPS[0]!, call, grade: call.grade, recordings: [], pastDays: good.map((_, k) => String(k)), pastIds: [], apart: { n: 0, why: [] }, among: null, sized: true, bearing: FRONT });
    if (good.length < 4 && d.decide) good.push(now[0]!);
    const month = Math.round((start - d.ago) / 30);
    return { id: String(i), label: month ? `Month ${month}` : "First visit", db: now[0]!.c.bands.find((b) => b.band[0] === 5000)!.db, tone: call.grade, words: GRADES[call.grade], lines: words.slice(0, 2) };
  });
  writeFileSync("src/product/demo.json", JSON.stringify(rows));
  console.log(Object.keys(all).length, "recordings measured");
}
