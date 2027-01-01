import "server-only";
import { z } from "zod";

import type { apiFetch } from "@/lib/api-client";
import { CONSENT_TEXT_VERSION } from "@/lib/push/consent";
import { clientIpFrom } from "@/lib/signup";

const PATH = "/v1/push/subscriptions";

// The API checks the address and the keys; this only checks the shape.
const schema = z.object({
  endpoint: z.string().max(2048),
  keys: z.object({ p256dh: z.string().max(100), auth: z.string().max(30) }),
});

export type Source = "thank_you" | "devotional" | "menu" | "notifications" | "card" | "resubscribe";

export function platformOf(userAgent: string | null): "desktop" | "android" | "ios" | "other" {
  if (!userAgent) return "other";
  if (/iPhone|iPad|iPod/.test(userAgent)) return "ios";
  if (/Android/.test(userAgent)) return "android";
  return /Macintosh|Windows|Linux|CrOS/.test(userAgent) ? "desktop" : "other";
}

/** Hands a browser's subscription to the API. Answers 400 without calling it for anything else. */
export async function saveSubscription(
  value: unknown,
  source: Source,
  headers: Headers,
  fetchApi: typeof apiFetch,
): Promise<number> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return 400;
  const { status } = await fetchApi(PATH, {
    method: "POST",
    body: {
      ...parsed.data,
      platform: platformOf(headers.get("user-agent")),
      consent_text_version: CONSENT_TEXT_VERSION,
      source,
    },
    clientIp: clientIpFrom(headers),
  });
  return status;
}

export async function removeSubscription(
  endpoint: string,
  headers: Headers,
  fetchApi: typeof apiFetch,
): Promise<void> {
  await fetchApi(PATH, {
    method: "DELETE",
    body: { endpoint },
    clientIp: clientIpFrom(headers),
  });
}
