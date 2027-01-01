"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "./menu";
const all = [["/how", "How it works"], ["/method", "Tests and limits"], ["/pricing", "Pricing"], ["/help", "Help"]] as const;
export function SiteMenu() { const at = usePathname(); return <Menu><nav aria-label="Main">{all.map(([to, name]) => <Link key={to} href={to} aria-current={at === to ? "page" : undefined}>{name}</Link>)}<a href="/sign-in">Sign in</a></nav></Menu>; }
export function AppNav({ account }: { account: boolean }) {
  const at = usePathname(), links = [["/app", "Machines"], ["/app/spindles", "Spindles"], ["/app/routines", "Routines and sensors"], ["/app/found", "What was found"], ["/app/history", "History"], ["/app/settings", "Settings"], ...(account ? [["/app/account", "My account"]] : [])] as [string, string][];
  return <nav aria-label="Main">{links.map(([to, name]) => <Link key={to} href={to} aria-current={at === to || (to !== "/app" && at.startsWith(`${to}/`)) || (to === "/app" && /^\/app\/(machines|visits)/.test(at)) ? "page" : undefined}>{name}</Link>)}</nav>;
}
