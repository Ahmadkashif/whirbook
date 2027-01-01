import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Count } from "@/client/count";
export const metadata: Metadata = { title: "Pricing", description: "From $79 a month for 15 machines. 14 days free with 20 machines, no card." };
export default function Page() {
  return <div className="inner"><h1>You pay by the number of machines</h1><Count plans={product.plans.map((p) => ({ id: p.id, name: p.name, monthly: p.monthly, machines: p.limits.machines!, people: p.limits.members, gb: p.limits.storageMb / 1000 }))} />
    <dl className="asks"><div><dt>What is in every plan?</dt><dd>Everything: calls, reports, customer links, the record of what was found, and exports. Plans differ in size only.</dd></div><div><dt>Which sensor do I need?</dt><dd>One you already have, if it saves CSV or WAV files with 10,000 samples a second or more. We don&apos;t sell sensors.</dd></div><div><dt>What counts as a machine?</dt><dd>Each spindle position you follow. One you put out of use keeps its past and doesn&apos;t count.</dd></div><div><dt>What is free?</dt><dd>14 days with 20 machines and ten people. No card.</dd></div><div><dt>And after that?</dt><dd>You can still read and download everything. Choose a plan to make changes.</dd></div><div><dt>More than 150 machines?</dt><dd><Link href="/contact">Write to us</Link> with the number.</dd></div><div><dt>Can we stop?</dt><dd>Any month. The plan runs to the end of the month you paid for.</dd></div></dl></div>;
}
