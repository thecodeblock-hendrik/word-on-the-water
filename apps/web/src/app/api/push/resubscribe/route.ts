import { apiFetch } from "@/lib/api-client";
import { resubscribe } from "@/lib/push/resubscribe";

/** Where the service worker sends a replaced push subscription (see lib/push/resubscribe). */
export async function POST(request: Request) {
  return resubscribe(request, apiFetch);
}
