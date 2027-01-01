import { beforeEach, describe, expect, it, vi } from "vitest";

import { removePush, savePush } from "@/lib/actions/push";

const apiFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({ apiFetch }));
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({ "user-agent": "Mozilla/5.0 (Linux; Android 14)", "x-real-ip": "203.0.113.9" }),
}));

const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "public", auth: "secret" },
};

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue(new Response(null, { status: 200 }));
});

describe("savePush", () => {
  it("sends the subscription with where and on what it was turned on", async () => {
    expect(await savePush(subscription, "menu")).toBe(true);
    expect(apiFetch).toHaveBeenCalledWith("/v1/push/subscriptions", {
      method: "POST",
      body: {
        ...subscription,
        platform: "android",
        consent_text_version: "2026-12",
        source: "menu",
      },
      clientIp: "203.0.113.9",
    });
  });

  it.each(["notifications", "card"] as const)("knows %s as a place", async (place) => {
    expect(await savePush(subscription, place)).toBe(true);
  });

  it("says when the API refuses", async () => {
    apiFetch.mockResolvedValue(new Response(null, { status: 429 }));
    expect(await savePush(subscription, "menu")).toBe(false);
  });

  // A Server Action's arguments come from the browser: they may be anything.
  it.each([
    [{ endpoint: "x" }, "menu"],
    [subscription, "resubscribe"],
  ])("does not call the API for %j from %s", async (value, source) => {
    expect(await savePush(value, source as "menu")).toBe(false);
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe("removePush", () => {
  it("asks the API to forget the address", async () => {
    apiFetch.mockResolvedValue(new Response(null, { status: 204 }));
    await removePush(subscription.endpoint);
    expect(apiFetch).toHaveBeenCalledWith("/v1/push/subscriptions", {
      method: "DELETE",
      body: { endpoint: subscription.endpoint },
      clientIp: "203.0.113.9",
    });
  });
});
