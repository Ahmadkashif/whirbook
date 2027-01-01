import type { Metadata } from "next";
import Link from "next/link";
import { Start } from "@/client/start";
import { Tag } from "@/client/view";
export const metadata: Metadata = { title: "How it works", description: "One visit from sensor to signed call: record, add the files, read the evidence, decide, and later write down what was inside." };
/** Two short stretches of a wave: one whole, one with its tops cut off. */
function Waves() {
  const wave = (cut: number) => Array.from({ length: 241 }, (_, i) => { const y = Math.sin(i / 6) * 30 + Math.sin(i / 2.3) * 16; return `${i ? "L" : "M"}${i} ${(50 - Math.max(-cut, Math.min(cut, y))).toFixed(1)}`; }).join("");
  return <div className="waves">{([["Kept", 99], ["Sent back: the tops are cut off", 24]] as const).map(([w, cut]) => <figure key={w}><svg viewBox="0 0 240 100" preserveAspectRatio="none" aria-hidden="true"><path d={wave(cut)} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg><figcaption>{w}</figcaption></figure>)}</div>;
}
export default function Page() {
  return (
    <div className="inner visit"><h1>One visit, from the sensor to your signature</h1>
      <ol>
        <li><div><h2>Put the sensor on the usual spot</h2><p>Warm the spindle. Open the machine&apos;s page on your phone, and it lists the steps: which bearing, which direction, which speed, and where exactly the sensor sits.</p></div><blockquote><p>Front bearing, across the spindle, 3,000 rpm. On the flat above the front bearing.</p></blockquote></li>
        <li><div><h2>Record twice, and add the files</h2><p>Use your own sensor and its app. Add the CSV or WAV files from the phone or later from the office. Each file is checked before it counts.</p></div><Waves /></li>
        <li><div><h2>Read the evidence</h2><p>The program gives its call and shows why, in words and in a picture: which level rose and by how much, what would be chance, and whether a pattern knocks in step with the bearing. It says how many good recordings the call rests on.</p></div><blockquote><p><Tag grade="look" big /></p><p>Sound above 5 kHz is 11.5 dB over this spindle&apos;s usual, 3.8 times higher. Up to 7.5 dB can be chance.</p></blockquote></li>
        <li><div><h2>Make the call yourself</h2><p>Accept it, or change it and say why. You heard the machine and spoke to the operator. The program didn&apos;t. Your name goes under the call.</p></div><blockquote><p>Program: Watch. You: Look inside soon.</p><p>&quot;The operator says it runs hot since the crash in May.&quot;</p></blockquote></li>
        <li><div><h2>Send the report</h2><p>Your customer gets a PDF or a link under your firm&apos;s name, and can ask for a call with one tap.</p></div><blockquote><p>Please call me about this</p></blockquote></li>
        <li><div><h2>Write down what was inside</h2><p>When the spindle is opened, today or in a year, note what you found and add a photo. It stands beside the call before it, and the rebuilt spindle starts a new past.</p></div><blockquote><p>Bearing damage, inner ring. The call before it: <Tag grade="look" /></p></blockquote></li>
      </ol>
      <p className="note-small">The examples on this page are made up.</p><p className="go"><Start /><Link href="/help">Questions about files and sensors</Link></p></div>
  );
}
