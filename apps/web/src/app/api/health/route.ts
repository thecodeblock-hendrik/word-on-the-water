import { connection } from "next/server";

import { apiFetch } from "@/lib/api-client";

/** Reports ok when the web app can reach the API. No database query, so uptime checks let Neon sleep. */
export async function GET() {
  // Without this the response is prerendered at build time and would not prove the function is alive.
  await connection();
  const alive = await apiFetch("/health/live").then(
    (response) => response.ok,
    () => false,
  );
  return Response.json(
    { status: alive ? "ok" : "unavailable" },
    { status: alive ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
