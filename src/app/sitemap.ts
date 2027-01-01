import type { MetadataRoute } from "next";
import { product } from "@config";
const base = process.env.APP_URL ?? `http://127.0.0.1:${product.port}`;
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/how", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms"].map((p) => ({ url: `${base}${p || "/"}` })); }
