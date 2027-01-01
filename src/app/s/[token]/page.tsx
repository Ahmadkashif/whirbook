import { notFound } from "next/navigation";
import { Answer } from "@/client/desk";
import { quiet } from "@/client/quiet";
import { Overlay } from "@/client/view";
import { callMeans, callName, differ, FOOT, reportOf } from "@/product/papers";
import { GRADES, type VisitRow } from "@/product/types";
import { evidence, longDay, restsOn, stepName } from "@/product/words";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";
export const metadata = quiet("Your report");
/** What the machine's owner sees: one decided visit, nothing else. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row, workspaceId } = await pageShare<VisitRow>("visit", token);
  if (!row.decided_at) notFound();
  const { firm, machine: m, spindle, visit: v, sent, steps } = reportOf(scoped(workspaceId), workspaceId, row.id);
  return (
    <main className="letter">
      <p className="from">{firm}</p>
      <h1>{m.name}</h1><p>{[m.customer, m.make, m.serial && `serial ${m.serial}`, `spindle ${spindle.maker} ${spindle.model}`].filter(Boolean).join(", ")}. Recorded on {longDay(v.day)} by {v.by_name}.</p>
      <section className={`verdict ${v.grade ?? "none"}`} aria-labelledby="c"><h2 id="c">{callName(v, sent)}</h2><p>{callMeans(v, sent)}</p>{v.reason && <p>{v.reason}</p>}<p>Decided by {v.decided_by}.{differ(v, sent) && ` The program said "${GRADES[sent.grade]}".`}</p></section>
      <Answer token={token} answer={v.answer} />
      {v.note && <p>Note from the visit: {v.note}</p>}
      {steps.map(({ s, lines }) => <section key={stepName(s.step) + s.step.spot} className="proof"><div><h2>{stepName(s.step)}</h2><ul>{evidence(s).map((e) => <li key={e}>{e}</li>)}</ul>{s.call && <p className="rests">{restsOn(s)}</p>}</div>{lines && <Overlay l={lines} tone={s.grade} />}</section>)}
      <p>{FOOT}</p>
    </main>
  );
}
