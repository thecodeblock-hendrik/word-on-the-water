import { type NextRequest, NextResponse } from "next/server";

import { buildCsp } from "@/lib/csp";
import { isVideosEnabled } from "@/lib/videos/flag";

/** Sets a per-request CSP nonce. Report-only mode (CSP_REPORT_ONLY=1) is for staging. */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const name =
    process.env.CSP_REPORT_ONLY === "1"
      ? "Content-Security-Policy-Report-Only"
      : "Content-Security-Policy";
  // A proxy chain can send a list ("https, http"); the first value is the client-facing one.
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const protocol = forwarded || request.nextUrl.protocol;
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === "development",
    upgradeInsecure: protocol.replace(":", "").toLowerCase() === "https",
    // On every page: a visitor can reach the videos without loading a new document.
    videos: isVideosEnabled(),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(name, csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set(name, csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Skip API routes and static assets; skip prefetches so they are not given a nonce.
      source: "/((?!api/|_next/static/|_next/image|favicon.ico|sw.js|offline.html).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
