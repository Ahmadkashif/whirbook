// Pieces that only show things. They work on the server and in the browser.
import type { CSSProperties } from "react";
import type { Grade } from "@/engine/call";
import type { Lines } from "@/product/papers";
import { GRADES, type StepCall } from "@/product/types";
import { bandWords, changeWords, db, LEVELS } from "@/product/words";

/** The call as a word on its temper colour, with a mark of its own shape, so it never rests on colour alone. */
export function Tag({ grade, big, words }: { grade: Grade | null; big?: boolean; words?: string }) {
  const g = grade ?? "none", mark = { fine: "M3 9h12", watch: "M3 12h4l2-6 2 6h4", look: "M3 14h3l3-11 3 11h3", "no-past": "M4 9h2M8 9h2M12 9h2", cannot: "M5 5l8 8M13 5l-8 8", none: "M4 9h2M8 9h2M12 9h2" }[g];
  return <span className={`tag ${g}${big ? " big" : ""}`}><svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d={mark} fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinejoin="round" strokeLinecap="round" /></svg>{words ?? (grade ? GRADES[grade] : "No visit yet")}</span>;
}
const path = (a: number[], top: number) => a.map((d, i) => `${i ? "L" : "M"}${i} ${(100 - (d / top) * 96).toFixed(1)}`).join("");
/** Today over one good day from the past. */
export function Overlay({ l, tone }: { l: Lines; tone: Grade }) {
  const n = l.now.length, top = Math.max(15, ...l.now, ...(l.past ?? [])), turns = Math.round(n * l.step);
  return (
    <figure className="overlay">
      <div className="plot"><svg viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" aria-hidden="true">{l.past && <path d={path(l.past, top)} className="then" />}<path d={path(l.now, top)} className={`now ${tone}`} /></svg>
        {l.marks.map((m, i) => <span key={m.at} className={m.at > turns * .7 ? "mark end" : "mark"} style={{ left: `${(m.at / turns) * 100}%` } as CSSProperties}><i>{i ? "twice that" : m.name}</i></span>)}</div>
      <p className="axis" aria-hidden="true"><span>0</span><span>{turns / 2} times a turn</span><span>{turns}</span></p>
      <figcaption>How often a knock comes back per turn of the shaft, in the sound from {bandWords(l.band)}. {l.past ? "Grey: one good recording from this spindle's past." : "Nothing from the past could be laid beside it."}</figcaption>
    </figure>
  );
}
/** The five levels of one step against the spindle's own usual. */
export function Levels({ s }: { s: StepCall }) {
  if (!s.call || !s.call.past) return null;
  return (
    <div className="wide" tabIndex={0} role="region" aria-label="Levels at this step"><table className="levels"><thead><tr><th scope="col">Level</th><th scope="col">Against usual</th><th scope="col">Can be chance</th><th scope="col"><span className="sr">Picture</span></th></tr></thead>
      <tbody>{s.call.changes.map((c) => <tr key={c.level} className={c.up ? "up" : undefined}><th scope="row">{LEVELS[c.level].name}<small>{LEVELS[c.level].hint}</small></th><td>{c.change >= 0 ? "+" : ""}{db(c.change)}{c.up && <b> Up</b>}</td><td>up to {db(c.allowed)}</td><td title={c.up ? changeWords(c) : undefined}><span className="rail" aria-hidden="true"><i className="ok" style={{ width: `${Math.min(100, (c.allowed / 24) * 100)}%` }} /><i className="dot" style={{ left: `${Math.max(0, Math.min(100, (c.change / 24) * 100))}%` }} /></span></td></tr>)}</tbody></table></div>
  );
}
