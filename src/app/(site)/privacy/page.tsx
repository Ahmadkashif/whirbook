// DRAFT: a lawyer must review this page before launch. Tracked in STATUS.md.
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Privacy", description: "What Whirbook keeps about your firm, your customers and their machines, who can see it, and how it is deleted." };
export default function Page() {
  return <div className="ruled"><h1>Privacy</h1><p className="lead">Your recordings are here for one job: to compare a spindle with its own past. We don&apos;t sell them, train anything on them, show ads or use trackers.</p>
    <h2>What we keep</h2><ul><li>Your name, email address and a scrambled form of your password</li><li>Your firm&apos;s time zone, as your browser gives it or as you set it</li><li>Customers, machines, serial numbers and spindle models that you type in</li><li>Recordings, what was measured from them, your calls, notes, photos and what was found inside</li><li>A history of who did what</li><li>The network address and browser type of each sign-in</li><li>Messages sent from our contact page</li></ul>
    <h2>Who can see it</h2><p>People in your workspace. Anyone who has a link that you made to a report, until you switch it off or it ends after 90 days. Other firms never see your machines, and your machines are compared only with each other. Stripe handles cards, and we never see the number. The companies that host our servers and send our email handle data for us.</p>
    <h2>Taking it out or deleting it</h2><p>Download everything from Settings at any time, recordings included. Deleting a machine, a workspace or your account deletes its data from our live system straight away. Backups are overwritten later. Samples are deleted after 24 hours.</p>
    <h2>Cookies</h2><p>One, which keeps you signed in.</p></div>;
}
