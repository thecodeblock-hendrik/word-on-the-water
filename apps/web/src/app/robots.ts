import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

/** Crawlers may read the whole site except the API routes and the ESV (docs/archive/esv_build.md). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/bible/esv/"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
