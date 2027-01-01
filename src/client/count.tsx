"use client";
import Link from "next/link";
import { useState } from "react";
/** The price for a number of machines, by the month and by the machine. */
export function Count({ plans }: { plans: { id: string; name: string; monthly: number; machines: number; people: number; gb: number }[] }) {
  const [n, setN] = useState(12), most = plans.at(-1)!.machines, fit = plans.find((p) => p.machines >= n)!;
  return (
    <div className="count"><p data-part="field"><label htmlFor="n">Machines you look after</label><input id="n" type="range" min={1} max={most} value={n} onChange={(e) => setN(+e.target.value)} aria-valuetext={`${n} machines`} /></p>
      <p className="sum" aria-live="polite"><b>{n} {n === 1 ? "machine" : "machines"}</b>: the {fit.name} plan, <b>${fit.monthly} a month</b>. That is ${Math.ceil((fit.monthly * 12) / n).toLocaleString("en-US")} a year for each machine.</p>
      <div className="wide" tabIndex={0} role="region" aria-label="Plans"><table><thead><tr><th scope="col">Plan</th><th scope="col">Machines</th><th scope="col">People</th><th scope="col">Recordings kept</th><th scope="col">A month</th></tr></thead><tbody>{plans.map((p) => <tr key={p.id} className={p === fit ? "fit" : undefined}><th scope="row">{p.name}{p === fit && <small>fits {n}</small>}</th><td>up to {p.machines}</td><td>{p.people}</td><td>{p.gb} GB</td><td>${p.monthly}</td></tr>)}</tbody></table></div>
      <p><Link className="button" href="/sign-up">Start 14 days free</Link></p></div>
  );
}
