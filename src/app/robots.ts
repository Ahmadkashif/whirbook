import type { MetadataRoute } from "next";
import { product } from "@config";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", disallow: ["/app", "/api", "/invite", "/reset"] }, sitemap: `${process.env.APP_URL ?? `http://127.0.0.1:${product.port}`}/sitemap.xml` }; }
