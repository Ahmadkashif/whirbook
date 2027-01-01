"use client";
import { useState } from "react";
import { send } from "./send";
/** Opens the sample workspace. No account. */
export function Start({ children = "Open the sample workshop", className = "button" }: { children?: string; className?: string }) {
  const [say, setSay] = useState(""), [busy, setBusy] = useState(false);
  return <span className="start"><button type="button" className={className} disabled={busy} onClick={async () => { setBusy(true); setSay(""); try { await send("/api/sample"); window.location.assign("/app"); } catch (e) { setSay((e as Error).message); setBusy(false); } }}>{busy ? "Opening the sample" : children}</button><span role="alert">{say}</span></span>;
}
