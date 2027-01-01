import "server-only";
import { z } from "zod";

import type { apiFetch } from "@/lib/api-client";
import { CONSENT_TEXT_VERSION } from "@/lib/push/consent";
import { clientIpFrom } from "@/lib/signup";

// The API checks the address and the keys; this only checks the shape.
const schema = z.object({
  endpoint: z.string().max(2048),
  keys: z.object({ p256dh: z.string().max(100), auth: z.string().max(30) }),
});

export function platformOf(userAgent: string | null): "desktop" | "android" | "ios" | "other" {
  if (!userAgent) return "other";
  if (/iPhone|iPad|iPod/.test(userAgent)) return "ios";
  if (/Android/.test(userAgent)) return "android";
  return /Macintosh|Windows|Linux|CrOS/.test(userAgent) ? "desktop" : "other";
}

/**
 * Saves the subscription a browser replaced, sent by the service worker. Only JSON is read: another
 * site cannot post it here without a preflight, which we do not answer.
 */
export async function resubscribe(request: Request, fetchApi: typeof apiFetch): Promise<Response> {
  const isJson = request.headers.get("content-type")?.startsWith("application/json");
  const parsed = schema.safeParse(isJson ? await request.json().catch(() => null) : null);
  if (!parsed.success) return new Response(null, { status: 400 });

  const { status } = await fetchApi("/v1/push/subscriptions", {
    method: "POST",
    body: {
      ...parsed.data,
      platform: platformOf(request.headers.get("user-agent")),
      consent_text_version: CONSENT_TEXT_VERSION,
      source: "resubscribe",
    },
    clientIp: clientIpFrom(request.headers),
  });
  return new Response(null, { status });
}
