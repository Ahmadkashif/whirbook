import Link from "next/link";
import { Cutaway } from "@/client/cutaway";
import { BearingTool } from "@/client/desk";
import { Start } from "@/client/start";
import { type Fall, Waterfall } from "@/client/waterfall";
import { FRONT } from "@/product/story";
import { orders } from "@/engine/bearing";
import demo from "@/product/demo.json";
import { score } from "@/product/score";
export default function Page() {
  const inner = orders(FRONT).inner;
  return (
    <>
      <section className="hero"><div className="say"><h1>Know what each spindle sounded like when it was good</h1><div><p className="lead">Record a spindle for ten seconds on every service visit. Whirbook holds it against that spindle&apos;s own good past and shows you what is new. You make the call.</p><p className="go"><Start /><Link href="/sign-up">Start your own book, 14 days free</Link></p></div></div>
        <Waterfall rows={demo as Fall[]} turns={24} marks={[{ at: inner, name: "inner ring" }, { at: inner * 2, name: "twice that" }]} legend="One spindle, eight visits. Choose one." note="The dashed line is where a damaged inner ring would knock. Made-up recordings, measured and judged by the same program that you would use." /></section>

      <section className="cut"><div><h2>Same spot, same speed, same sensor</h2><p>Two recordings can only be compared when they were made the same way. Write your routine down once. Then every engineer in the firm repeats it.</p><p>If somebody used another sensor, another spot or another speed, Whirbook says so and gives no grade. A wrong comparison is worse than none.</p></div><Cutaway /></section>

      <section className="calls-row" aria-labelledby="three"><h2 id="three">Three calls, and two honest blanks</h2>
        <dl><div className="fine"><dt>Fine</dt><dd>Close to its own good past, on at least three good recordings.</dd></div><div className="watch"><dt>Watch</dt><dd>A level has risen, or a bearing pattern stands clear. Come back sooner.</dd></div><div className="look"><dt>Look inside soon</dt><dd>A new bearing pattern and a rise with it, in two recordings one after the other.</dd></div></dl>
        <p><b>Not enough past yet</b> and <b>Can&apos;t compare</b> are answers too. On a first visit you still see a strong bearing pattern if there is one, because a machine can be bad on the day you meet it.</p></section>

      <section className="try"><div className="intro"><h2>A damaged bearing keeps time</h2><p>A chip in a ring is hit each time a ball rolls over it. How often depends only on four sizes and the speed. Type yours in.</p></div><BearingTool /></section>

      <section className="inside"><p className="big">Of 4 spindles opened after you said &quot;Look inside soon&quot;, 3 had bearing damage.</p><div><h2>Your own record, not ours</h2><p>The line above is from the made-up sample. In your book it counts your calls. When a spindle is opened, you write down what was inside, and it stands beside the call that came before it. After a year you know how far to trust yourself and the program.</p></div></section>

      <section className="tested"><h2>What we tested, and what we couldn&apos;t</h2><p>{score.short}</p><p>We found no open recordings of worn machine tool spindles, so we make no claim about finding them. <Link href="/method">All results and limits</Link></p></section>

      <section className="last"><h2>Bring one machine</h2><p>Your sensor&apos;s CSV or WAV files are enough. There is nothing to install on the machine, and nothing connects to its control.</p><p className="go"><Link className="button" href="/sign-up">Start your own book</Link><Link href="/how">See a visit, step by step</Link></p></section>
    </>
  );
}
