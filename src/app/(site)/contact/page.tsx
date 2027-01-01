import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", description: "Write to Whirbook about your sensor's files, your account or a spindle you opened." };
export default function Page() { return <div className="inner contact"><div><h1>Write to us</h1><h2>Files we can&apos;t read yet</h2><p>Tell us the make of the recorder and paste the first ten lines.</p><h2>A spindle you opened</h2><p>If a call was wrong and you know what was inside, we want to hear about it. That is how the rule gets better.</p><h2>Please leave out</h2><p>Your customers&apos; names. We don&apos;t need them to help you.</p></div><ContactForm /></div>; }
