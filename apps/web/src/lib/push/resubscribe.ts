import "server-only";

import type { apiFetch } from "@/lib/api-client";
import { saveSubscription } from "@/lib/push/subscription";

/**
 * Saves the subscription a browser replaced, sent by the service worker. Only JSON is read: another
 * site cannot post it here without a preflight, which we do not answer.
 */
export async function resubscribe(request: Request, fetchApi: typeof apiFetch): Promise<Response> {
  const isJson = request.headers.get("content-type")?.startsWith("application/json");
  const value = isJson ? await request.json().catch(() => null) : null;
  const status = await saveSubscription(value, "resubscribe", request.headers, fetchApi);
  return new Response(null, { status });
}
