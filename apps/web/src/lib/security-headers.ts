/** Static security headers sent on every response. The CSP is handled separately. */
export const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: ["camera", "microphone", "geolocation", "payment", "usb", "interest-cohort"]
      .map((feature) => `${feature}=()`)
      .join(", "),
  },
];

/** The service worker and its offline page skip the proxy, so they carry their own policies. */
export const offlineHeaders = [
  {
    source: "/sw.js",
    headers: [
      { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
    ],
  },
  {
    source: "/offline.html",
    headers: [
      { key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'" },
    ],
  },
];
