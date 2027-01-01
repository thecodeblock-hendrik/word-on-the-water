import { describe, expect, it, vi } from "vitest";

import { resubscribe } from "@/lib/push/resubscribe";
import { platformOf } from "@/lib/push/subscription";

const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "public", auth: "secret" },
};

const request = (body: string, type = "application/json") =>
  new Request("https://site.test/api/push/resubscribe", {
    method: "POST",
    headers: { "Content-Type": type, "User-Agent": "Mozilla/5.0 (Linux; Android 14)" },
    body,
  });

const api = (status = 200) => vi.fn(async () => new Response("{}", { status }));

describe("saving a replaced subscription", () => {
  it("hands it to the API, marked as a resubscribe", async () => {
    const fetchApi = api();
    const body = JSON.stringify({ ...subscription, expirationTime: null });
    const response = await resubscribe(request(body), fetchApi);

    expect(response.status).toBe(200);
    expect(fetchApi).toHaveBeenCalledWith("/v1/push/subscriptions", {
      method: "POST",
      body: {
        ...subscription,
        platform: "android",
        consent_text_version: "2026-12",
        source: "resubscribe",
      },
      clientIp: undefined,
    });
  });

  it("passes on the API's refusal", async () => {
    const response = await resubscribe(request(JSON.stringify(subscription)), api(503));
    expect(response.status).toBe(503);
  });

  // A form on another site can post text, but not JSON without a preflight it would fail.
  it.each([
    ["a body that is not JSON", request("{")],
    ["another content type", request(JSON.stringify(subscription), "text/plain")],
    ["no keys", request(JSON.stringify({ endpoint: subscription.endpoint }))],
  ])("refuses %s without calling the API", async (_name, bad) => {
    const fetchApi = api();
    expect((await resubscribe(bad, fetchApi)).status).toBe(400);
    expect(fetchApi).not.toHaveBeenCalled();
  });
});

describe("the platform", () => {
  it.each([
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", "ios"],
    ["Mozilla/5.0 (Linux; Android 14; Pixel 7)", "android"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "desktop"],
    ["Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0", "desktop"],
    ["curl/8", "other"],
    [null, "other"],
  ])("of %s is %s", (agent, platform) => {
    expect(platformOf(agent)).toBe(platform);
  });
});
