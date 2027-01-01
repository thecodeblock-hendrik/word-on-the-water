import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ORIGIN = "https://site.test";
const source = readFileSync(path.resolve(__dirname, "../../public/sw.js"), "utf8");

const subscription = (endpoint: string) => ({ toJSON: () => ({ endpoint }) });

/** Runs sw.js against a stand-in worker scope, and hands it events. */
function startWorker() {
  const listeners = new Map<string, (event: unknown) => void>();
  const scope = {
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
  new Function("self", "caches", "fetch", source)(scope, {}, send);

  async function dispatch(name: string, event: object) {
    const waiting: Promise<unknown>[] = [];
    listeners.get(name)!({ ...event, waitUntil: (p: Promise<unknown>) => waiting.push(p) });
    await Promise.all(waiting);
  }
  return { scope, send, dispatch };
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
      data: { url: "/devotionals" },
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
