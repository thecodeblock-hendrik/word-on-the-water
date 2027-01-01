// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { watchUnread } from "@/lib/push/unread";

const match = vi.fn();
vi.stubGlobal("caches", { match });
const holds = (read: boolean) =>
  match.mockImplementation(async () => new Response(JSON.stringify([{ read }])));

const marked = () => document.documentElement.hasAttribute("data-unread");

beforeEach(() => {
  document.documentElement.removeAttribute("data-unread");
  match.mockReset();
});

describe("watchUnread", () => {
  it("marks the page while anything is unread, and follows changes", async () => {
    holds(false);
    const stop = watchUnread();
    await vi.waitFor(() => expect(marked()).toBe(true));

    holds(true);
    dispatchEvent(new Event("notices-changed"));
    await vi.waitFor(() => expect(marked()).toBe(false));

    holds(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() => expect(marked()).toBe(true));
    stop();
  });

  it("puts the number unread on the app icon, where the device has one", async () => {
    const setAppBadge = vi.fn(async () => {});
    Object.assign(navigator, { setAppBadge });
    match.mockImplementation(
      async () => new Response(JSON.stringify([{ read: false }, { read: true }, { read: false }])),
    );
    const stop = watchUnread();
    await vi.waitFor(() => expect(setAppBadge).toHaveBeenLastCalledWith(2));

    holds(true);
    dispatchEvent(new Event("notices-changed"));
    await vi.waitFor(() => expect(setAppBadge).toHaveBeenLastCalledWith(0));
    stop();
    Reflect.deleteProperty(navigator, "setAppBadge");
  });

  it("marks nothing before anything has arrived", async () => {
    match.mockResolvedValue(undefined);
    watchUnread()();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(marked()).toBe(false);
  });

  it("marks nothing where the browser will not keep a list", async () => {
    match.mockRejectedValue(new Error("SecurityError"));
    watchUnread()();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(marked()).toBe(false);
  });
});
