// DRAFT: a lawyer must review this page before launch. Tracked in STATUS.md.
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", description: "The agreement for using Whirbook, in plain words." };
export default function Page() {
  return <div className="ruled"><h1>Terms</h1><p className="lead">By using Whirbook you agree to these terms.</p>
    <h2>What it is</h2><p>A tool that compares recordings of a spindle with earlier ones. It can miss damage, and it can point at a healthy bearing. It isn&apos;t a safety device, an inspection or a forecast. It doesn&apos;t say that a machine is safe to run or when it will fail.</p>
    <h2>What you do</h2><p>A trained person makes every call and answers for it. Follow the machine maker&apos;s rules and your safety rules when you fix a sensor near a turning spindle. Record only machines that you may work on. Tell your customer when a call was changed.</p>
    <h2>Your data</h2><p>It stays yours. You let us store it and show it to the people you choose.</p>
    <h2>Paying</h2><p>Plans are paid a month ahead and renew until you cancel. Cancel at any time and keep the plan until the month ends. We tell you before a price changes.</p>
    <h2>Ending</h2><p>You can delete your account at any time. We may close an account that breaks the law or puts people at risk, and will give you time to take your data out where we can.</p>
    <h2>Limits</h2><p>We work to keep the service right and running, but can&apos;t promise it will never be wrong or unavailable. Where the law allows, our responsibility is limited to what you paid us in the past year.</p></div>;
}
