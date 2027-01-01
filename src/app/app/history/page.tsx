import type { Metadata } from "next";
import { history } from "@/server/audit";
import { clock } from "@/product/words";
import { zoneOf } from "@/server/zone";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "History" };
const says: Record<string, string> = { "workspace.created": "made the workspace", "workspace.exported": "downloaded the workspace", "file.added": "added a file", "file.deleted": "deleted a file", "sensor.added": "added a sensor", "sensor.retired": "put a sensor out of use", "sensor.back": "put a sensor back", "sensor.deleted": "deleted a sensor", "spindle.added": "added a spindle model", "spindle.changed": "changed a spindle model", "spindle.deleted": "deleted a spindle model", "routine.added": "added a routine", "routine.retired": "put a routine out of use", "routine.back": "put a routine back", "routine.deleted": "deleted a routine", "machine.added": "added a machine", "machine.changed": "changed a machine", "machine.retired": "put a machine out of use", "machine.back": "put a machine back", "machine.deleted": "deleted a machine", "visit.added": "started a visit", "visit.deleted": "deleted a visit", "visit.decided": "decided a visit", "visit.reopened": "took a call back", "visit.good": "named a visit good", "visit.notgood": "took a visit out of the good past", "recording.added": "added a recording", "recording.deleted": "deleted a recording", "opening.added": "wrote down what was found", "opening.deleted": "took a finding out", "report.answered": "answered a report", "workspace.zone": "set the time zone", "link.made": "made a link", "link.renewed": "replaced a link", "link.stopped": "switched off a link" };
export default async function Page() {
  const ws = await pageWorkspace(), { zone } = zoneOf(ws);
  return <><h1>History</h1><p>The last 200 changes. The full record, with every line as it was, is in the export.</p>
    <ul className="log">{history(ws.id, { count: 200 }).map((h) => <li key={h.id}><time dateTime={h.at}>{clock(zone, h.at)}</time> <b>{h.user_name}</b> {says[h.action] ?? h.action.replace(".", " ")}{h.subject && `: ${h.subject}`}{h.action === "visit.decided" && ` (program: ${h.before}, person: ${h.after})`}</li>)}</ul></>;
}
