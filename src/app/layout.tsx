import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { product } from "@config";
import "./globals.css";
// B612 was drawn for cockpit screens: figures and letters that stay apart at arm's length.
const face = localFont({ src: [{ path: "../../node_modules/@fontsource/b612/files/b612-latin-400-normal.woff2", weight: "400" }, { path: "../../node_modules/@fontsource/b612/files/b612-latin-700-normal.woff2", weight: "700" }], variable: "--face", adjustFontFallback: "Arial" });
export const metadata: Metadata = {
  title: { default: `${product.name}: every spindle's own past, for machine tool service`, template: `%s | ${product.name}` },
  description: "For firms that service machine tools. Record a spindle on each visit, and see what changed against that spindle's own good past: fine, watch, or look inside soon.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
};
export const viewport: Viewport = { themeColor: "#1b2329" };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="en" className={face.variable}><body>{children}</body></html>; }
