import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { readNotices } from "@/lib/push/notices";

const ORIGIN = "https://site.test";
const source = readFileSync(path.resolve(__dirname, "../../public/sw.js"), "utf8");

const subscription = (endpoint: string) => ({ toJSON: () => ({ endpoint }) });

/** The browser's cache storage, which the worker writes the list to and the page reads. */
function fakeCaches() {
  const stored = new Map<string, string>();
  const cache = {
    match: async (key: string) => (stored.has(key) ? new Response(stored.get(key)) : undefined),
    put: async (key: string, response: Response) => void stored.set(key, await response.text()),
  };
  return { open: vi.fn(async () => cache) };
}

/** One holder at a time, in the order asked, as the Web Locks API does. */
function fakeLocks() {
  let last: Promise<unknown> = Promise.resolve();
  return {
    request: (_name: string, task: () => Promise<unknown>) => (last = last.then(task, task)),
  };
}

/** Runs sw.js against a stand-in worker scope, and hands it events. */
function startWorker() {
  const listeners = new Map<string, (event: unknown) => void>();
  const caches = fakeCaches();
  vi.stubGlobal("caches", caches);
  const scope = {
    navigator: { locks: fakeLocks(), setAppBadge: vi.fn(async () => {}) as unknown },
    location: { origin: ORIGIN },
    addEventListener: (name: string, listener: (event: unknown) => void) =>
      listeners.set(name, listener),
    registration: {
      showNotification: vi.fn(async () => {}),
      pushManager: {
        getSubscription: vi.fn(async (): Promise<unknown> => null),
        subscribe: vi.fn(async () => subscription("https://push.test/resubscribed")),
      },
    },
    clients: {
      matchAll: vi.fn(async (): Promise<unknown[]> => []),
      openWindow: vi.fn(async () => {}),
    },
  };
  const send = vi.fn(async () => new Response(null, { status: 200 }));
  new Function("self", "caches", "fetch", source)(scope, caches, send);

  async function dispatch(name: string, event: object) {
    const waiting: Promise<unknown>[] = [];
    listeners.get(name)!({ ...event, waitUntil: (p: Promise<unknown>) => waiting.push(p) });
    await Promise.all(waiting);
  }
  return { scope, caches, send, dispatch };
}

let worker: ReturnType<typeof startWorker>;
beforeEach(() => {
  worker = startWorker();
});

describe("a push", () => {
  const data = (text: string) => ({ data: { json: () => JSON.parse(text) } });

  it("shows the notification that was sent", async () => {
    const message = { title: "Friday", body: "A new devotion", url: "/devotionals", tag: "abc" };
    await worker.dispatch("push", data(JSON.stringify(message)));
    expect(worker.scope.registration.showNotification).toHaveBeenCalledWith("Friday", {
      body: "A new devotion",
      tag: "abc",
      icon: "/icons/icon-192.png",
      data: { url: "/devotionals", id: "abc" },
    });
  });

  it.each([
    ["no data", {}],
    ["data that is not JSON", data("{")],
  ])("still shows a notification with %s", async (_name, event) => {
    await worker.dispatch("push", event);
    expect(worker.scope.registration.showNotification).toHaveBeenCalledWith(
      "Word on the Water",
      expect.anything(),
    );
  });
});

describe("a tap", () => {
  const tap = async (url: unknown) => {
    const close = vi.fn();
    await worker.dispatch("notificationclick", { notification: { close, data: { url } } });
    expect(close).toHaveBeenCalled();
  };

  it("opens the notification's path", async () => {
    await tap("/devotionals");
    expect(worker.scope.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/devotionals`);
  });

  it.each([
    "https://elsewhere.test/page",
    "//elsewhere.test",
    "/\\elsewhere.test",
    "javascript:alert(1)",
    undefined,
  ])("opens the home page for %s", async (url) => {
    await tap(url);
    expect(worker.scope.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/`);
  });

  it("focuses a window already on that page", async () => {
    const focus = vi.fn(async () => {});
    worker.scope.clients.matchAll.mockResolvedValue([{ url: `${ORIGIN}/devotionals`, focus }]);
    await tap("/devotionals");
    expect(focus).toHaveBeenCalled();
    expect(worker.scope.clients.openWindow).not.toHaveBeenCalled();
  });
});

describe("the list of notifications", () => {
  const push = (tag: string, title = `Title ${tag}`) => {
    const message = { title, body: "Body", url: "/series", tag };
    return worker.dispatch("push", { data: { json: () => message } });
  };
  const tap = (id?: string) =>
    worker.dispatch("notificationclick", {
      notification: { close: vi.fn(), data: { url: "/series", id } },
    });
  const ids = async () => (await readNotices()).map((notice) => notice.id);

  it("starts empty", async () => {
    expect(await readNotices()).toEqual([]);
  });

  it("keeps what arrived, newest first and unread", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-01T06:00:00Z"), toFake: ["Date"] });
    await push("one");
    await push("two");
    vi.useRealTimers();
    expect(await readNotices()).toEqual(
      ["two", "one"].map((id) => ({
        id,
        title: `Title ${id}`,
        body: "Body",
        url: "/series",
        at: Date.parse("2027-01-01T06:00:00Z"),
        read: false,
      })),
    );
  });

  it("keeps the newest 20", async () => {
    for (let n = 1; n <= 21; n++) await push(String(n));
    const kept = await ids();
    expect(kept).toHaveLength(20);
    expect([kept[0], kept[19]]).toEqual(["21", "2"]);
  });

  it("lists a message sent again once", async () => {
    await push("one");
    await push("one", "Again");
    expect((await readNotices()).map((notice) => notice.title)).toEqual(["Again"]);
  });

  it("keeps both of two that arrive together", async () => {
    await Promise.all([push("one"), push("two")]);
    expect(await ids()).toHaveLength(2);
  });

  it("leaves out a push it cannot read", async () => {
    await worker.dispatch("push", {});
    expect(await readNotices()).toEqual([]);
  });

  it("still shows the notification when it cannot be kept", async () => {
    worker.caches.open.mockRejectedValueOnce(new Error("full"));
    await expect(push("one")).rejects.toThrow("full");
    expect(worker.scope.registration.showNotification).toHaveBeenCalled();
  });

  it("marks the one tapped as read", async () => {
    await push("one");
    await push("two");
    await tap("one");
    expect((await readNotices()).map((notice) => [notice.id, notice.read])).toEqual([
      ["two", false],
      ["one", true],
    ]);
  });

  it("opens the page for one that is not listed", async () => {
    await tap();
    expect(worker.scope.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/series`);
  });
});

describe("the number on the app icon", () => {
  const push = (tag: string) => {
    const message = { title: "Title", body: "Body", url: "/series", tag };
    return worker.dispatch("push", { data: { json: () => message } });
  };
  const badge = () => worker.scope.navigator.setAppBadge as ReturnType<typeof vi.fn>;

  it("counts the unread as they arrive, and drops one that is tapped", async () => {
    await push("one");
    await push("two");
    expect(badge()).toHaveBeenLastCalledWith(2);
    await worker.dispatch("notificationclick", {
      notification: { close: vi.fn(), data: { url: "/series", id: "one" } },
    });
    expect(badge()).toHaveBeenLastCalledWith(1);
  });

  it("is left alone where a device cannot show one", async () => {
    worker.scope.navigator.setAppBadge = undefined;
    await push("one");
    expect(await readNotices()).toHaveLength(1);
  });

  it("does not fail the push when the device refuses", async () => {
    badge().mockRejectedValue(new Error("NotAllowedError"));
    await expect(push("one")).resolves.toBeUndefined();
  });
});

describe("a replaced subscription", () => {
  const saved = (endpoint: string) => [
    "/api/push/resubscribe",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint }),
    },
  ];

  it("saves the one the browser gives", async () => {
    await worker.dispatch("pushsubscriptionchange", {
      newSubscription: subscription("https://push.test/new"),
    });
    expect(worker.send).toHaveBeenCalledWith(...saved("https://push.test/new"));
  });

  it("saves the current one when the browser gives none", async () => {
    worker.scope.registration.pushManager.getSubscription.mockResolvedValue(
      subscription("https://push.test/current"),
    );
    await worker.dispatch("pushsubscriptionchange", {});
    expect(worker.send).toHaveBeenCalledWith(...saved("https://push.test/current"));
  });

  it("subscribes again with the old options when there is none", async () => {
    const options = { userVisibleOnly: true, applicationServerKey: new ArrayBuffer(65) };
    await worker.dispatch("pushsubscriptionchange", { oldSubscription: { options } });
    expect(worker.scope.registration.pushManager.subscribe).toHaveBeenCalledWith(options);
    expect(worker.send).toHaveBeenCalledWith(...saved("https://push.test/resubscribed"));
  });

  it("does nothing when there is nothing to go on", async () => {
    await worker.dispatch("pushsubscriptionchange", {});
    expect(worker.send).not.toHaveBeenCalled();
  });
});
