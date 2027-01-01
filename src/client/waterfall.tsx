"use client";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useState } from "react";
import type { Grade } from "@/engine/call";
import { Tag } from "./view";

export type Fall = { id: string; label: string; db: number[]; tone: Grade; words: string; lines?: string[]; href?: string };
const N = 480, TALL = 100;
/** Every visit's pattern of knocks, oldest at the back, so a new line can be seen growing. */
export function Waterfall({ rows, turns, marks, note, children, legend = "Choose a visit" }: { rows: Fall[]; turns: number; marks: { at: number; name: string }[]; note: string; children?: ReactNode; legend?: string }) {
  const [at, setAt] = useState(rows.length - 1), row = rows[Math.min(at, rows.length - 1)]!, gap = Math.min(30, 210 / rows.length), high = TALL + gap * (rows.length - 1) + 6, top = Math.max(18, ...rows.flatMap((r) => r.db));
  return (
    <div className="fall">
      <div className={rows.length < 3 ? "ridges few" : "ridges"} style={{ "--high": high } as CSSProperties}>
        <svg viewBox={`0 0 ${N - 1} ${high}`} preserveAspectRatio="none" role="img" aria-label={`${rows.length} visits. ${rows.map((r) => `${r.label}: ${r.words}`).join(". ")}`}>
          {rows.map((r, i) => { const base = TALL + gap * i, line = r.db.map((d, x) => `${x ? "L" : "M"}${x} ${(base - (d / top) * TALL * 0.94).toFixed(1)}`).join(""); return <g key={r.id} className={`ridge ${r.tone}${i === at ? " on" : ""}`} onClick={() => setAt(i)}><path className="body" d={`${line}L${N - 1} ${base + gap + 6}L0 ${base + gap + 6}Z`} /><path className="edge" d={line} /></g>; })}
        </svg>
        {marks.map((m) => <span key={m.name + m.at} className={m.at > turns * .7 ? "mark end" : "mark"} style={{ left: `${(m.at / turns) * 100}%` }}><i>{m.name}</i></span>)}
      </div>
      <p className="axis" aria-hidden="true"><span>0</span><span>knocks per turn of the shaft</span><span>{turns}</span></p>
      <div className="pick">
        <fieldset><legend>{legend}</legend><div className="chips">{rows.map((r, i) => <label key={r.id} className={r.tone}><input type="radio" name={`fall-${rows[0]!.id}`} checked={i === at} onChange={() => setAt(i)} /><span>{r.label}</span></label>)}</div></fieldset>
        <div className="said" aria-live="polite"><p><Tag grade={row.tone} words={row.words} big /></p>{row.lines?.map((l) => <p key={l}>{l}</p>)}{row.href && <p><Link href={row.href}>Open this visit</Link></p>}</div>
      </div>
      <p className="note-small">{note}</p>
      {children}
    </div>
  );
}
