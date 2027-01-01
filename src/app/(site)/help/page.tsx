import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "Files, sensors, bearing sizes, and what to do when Whirbook gives no grade." };
const all: [string, string, [string, string][]][] = [
  ["files", "Files", [
    ["Which files can I add?", "CSV or plain text with one row for each sample, or WAV with 16, 24 or 32 bits. Up to 60 MB. A CSV may have a time column, a heading and several channels. We ask which column is your sensor, and remember it."],
    ["How long should a recording be?", "Ten seconds is plenty at 3,000 rpm. We need at least 4 seconds and 40 turns of the shaft. We measure up to 30 seconds."],
    ["Why two recordings?", "A bang on the table can lift one recording. A rise counts only when it is in both. Take them one after the other and don't move the sensor."],
    ["My file was refused", "The message says why. The usual reasons: the tops of the wave are cut off because the sensor's range is too small, the signal stood still because a link dropped out, or the sampling is too slow to hear a bearing. Record again."],
    ["How many g is full scale?", "A WAV file holds numbers from \u22121 to 1 and doesn't say what 1 is worth. Look in the recorder's settings or manual. A wrong value moves every level by the same amount, so changes still show, but the mm/s shown would be wrong."]]],
  ["routine", "Routine and sensor", [
    ["What makes a good routine?", "Warm the spindle first. No tool, or always the same holder. Coolant and other machines nearby off if you can. One speed high enough to use the bearing, such as 3,000 rpm. The sensor on flat bare metal, as near each bearing as you can reach."],
    ["Can I use another sensor for once?", "Yes, but that visit can't be compared with the past, and there will be no grade. A strong bearing pattern is still shown."],
    ["Why can't I change a routine?", "Because every recording made with it would stop being comparable. Add a new routine and start a past with it."]]],
  ["bearings", "Bearing sizes", [
    ["Which four sizes?", "The number of balls or rollers, their diameter, the pitch diameter, which is halfway between the bore and the outside diameter, and the contact angle. They are on the maker's sheet, or you can measure them when a spindle is open."],
    ["What if I don't have them?", "Leave them out. Levels are still compared, and the page says that no bearing pattern can be seen. The call can't go above Watch."],
    ["What if I typed them wrong?", "Sizes that can't be are refused. Others give knocks at the wrong place, so a real pattern may be missed. That is why a rise in level is never explained away because no pattern was found. Correct the sizes at any time. Open visits are worked out again, and calls already made stay as they were."]]],
  ["calls", "Calls and the past", [
    ["Who makes the call?", "You do. The program gives its own first, with the evidence. You accept it or change it, and say why if you change it. Both are kept."],
    ["Which visits are the good past?", "The ones you name. We tick the first four that look good. The past doesn't roll forward by itself, because a slow change would hide in it."],
    ["What happens after a rebuild?", "Write down what was found. The old past stays in the book, and a new one starts. A rebuilt spindle has its own sound."],
    ["Which day does it use?", "The day where your firm works. The time zone comes from the browser when you start your book, and an owner can change it in Settings."],
    ["Can I take a call back?", "The latest one, as long as the spindle wasn't opened after it. It is written in the history. The visit and the recordings it had stay as proof, and only an owner can delete them."],
    ["Does \"Fine\" mean that the machine is safe?", "No. It means that this spindle sounds close to its own good past at these speeds. Damage can be missed, above all at slow speed or light load."]]],
  ["customers", "Customers", [
    ["What does my customer see?", "One visit, behind a link that you make: your call, your reason, the note from the visit and the evidence. They can mark it as read or ask for a call. You can switch the link off."],
    ["Can I send a PDF?", "Yes. Every decided visit has one, under your firm's name."]]],
];
export default function Page() {
  return <div className="inner helps"><div><h1>Help</h1><nav aria-label="On this page"><ul>{all.map(([id, name]) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul></nav><p><Link href="/contact">Ask us something else</Link></p></div><div>{all.map(([id, name, qs]) => <section key={id} aria-labelledby={id}><h2 id={id}>{name}</h2>{qs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>)}</div></div>;
}
