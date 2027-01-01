"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="door"><h1>This page couldn&apos;t be shown</h1><p>Your saved work is safe. Try again, and write to us if it keeps happening.</p><p className="go"><button type="button" onClick={reset}>Try again</button><a href="/contact">Write to us</a></p></main>;
}
