import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  deleteAll,
  deleteNotice,
  markAllRead,
  markNotice,
  pathOf,
  readNotices,
  type Notice,
} from "@/lib/push/notices";

const notice = (id: string): Notice => ({ id, title: id, body: "", at: 0, read: false });

const announce = vi.fn();

beforeEach(async () => {
  const stored = new Map<string, string>([
    ["/notices.json", JSON.stringify([notice("two"), notice("one")])],
  ]);
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async (key: string) => (stored.has(key) ? new Response(stored.get(key)) : undefined),
      put: async (key: string, response: Response) => void stored.set(key, await response.text()),
    }),
  });
  let last: Promise<unknown> = Promise.resolve();
  vi.stubGlobal("navigator", {
    locks: { request: (_: string, task: () => unknown) => (last = last.then(task, task)) },
  });
  vi.stubGlobal("location", { origin: "https://site.test" });
  vi.stubGlobal("dispatchEvent", announce);
});

const state = async () => (await readNotices()).map(({ id, read }) => [id, read]);

describe("changing the list", () => {
  it("marks one read, and unread again", async () => {
    await markNotice("one", true);
    expect(await state()).toEqual([
      ["two", false],
      ["one", true],
    ]);
    expect((await markNotice("one", false)).map(({ read }) => read)).toEqual([false, false]);
  });

  it("marks them all read", async () => {
    await markAllRead();
    expect(await state()).toEqual([
      ["two", true],
      ["one", true],
    ]);
  });

  it("deletes one", async () => {
    await deleteNotice("two");
    expect(await state()).toEqual([["one", false]]);
  });

  it("says so, for the menu's dot", async () => {
    announce.mockClear();
    await markAllRead();
    expect(announce).toHaveBeenCalledWith(expect.objectContaining({ type: "notices-changed" }));
  });

  it("deletes them all", async () => {
    await deleteAll();
    expect(await state()).toEqual([]);
  });

  it("does not lose a change made at the same moment", async () => {
    await Promise.all([markNotice("one", true), deleteNotice("two")]);
    expect(await state()).toEqual([["one", true]]);
  });
});

describe("where a notification leads", () => {
  it.each([
    ["/series?week=1", "/series?week=1"],
    ["https://elsewhere.test/page", "/"],
    ["//elsewhere.test", "/"],
    ["javascript:alert(1)", "/"],
    [undefined, "/"],
  ])("takes %s to %s", (url, path) => {
    expect(pathOf(url)).toBe(path);
  });
});
