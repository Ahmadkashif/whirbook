import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { score } from "@/product/score";

test("the published figures are the ones in the results file", () => {
  const parts = readFileSync("bench/saarland-results.md", "utf8").split("\n## ").filter((p) => p.includes("(chosen beforehand)"));
  const lines = parts.flatMap((p) => p.split("\n").filter((l) => /^\| [123]0 /.test(l)).map((l) => l.split("|").map((c) => c.trim()).slice(1, -1)));
  expect(lines).toHaveLength(6);
  lines.forEach((l, i) => {
    const [, watch, falseLook, look, seen, fine, doubled] = score.rows[i]!, alarms = /^(\d+) of 12 \(Look: (\d+)\)$/.exec(l[1]!)!;
    expect(`${Number(alarms[1]) - Number(alarms[2])} of 12`).toBe(watch); expect(`${alarms[2]} of 12`).toBe(falseLook);
    expect([look, seen, fine]).toEqual([l[2], l[3], l[4]]);
    expect(l[7]!.replace(" of 12 /", " /")).toBe(doubled);
  });
});
