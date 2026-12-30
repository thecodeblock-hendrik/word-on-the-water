import { beforeEach, describe, expect, it, vi } from "vitest";

import { setStudyView } from "@/lib/actions/study-view";

const set = vi.fn();
let place: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ set, get: () => (place ? { value: place } : undefined) }),
  headers: async () => new Headers(),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`to ${to}`);
  },
}));

const path = "/studies/who-then-is-this/session-01";
const send = (view: string, at = "", to = path) => {
  const data = new FormData();
  data.set("view", view);
  data.set("at", at);
  data.set("path", to);
  return setStudyView(data);
};

beforeEach(() => {
  set.mockClear();
  place = undefined;
});

describe("Steps or One page", () => {
  it("is kept in a cookie and keeps the reader's place", async () => {
    await expect(send("page", "conditions")).rejects.toThrow(`to ${path}#conditions`);
    expect(set).toHaveBeenCalledWith("study-view", "page", expect.objectContaining({ path: "/" }));
    await expect(send("steps", "conditions")).rejects.toThrow(`to ${path}?step=conditions`);
    await expect(send("steps", "go-deeper")).rejects.toThrow(`to ${path}?step=pray`);
    await expect(send("steps")).rejects.toThrow(new RegExp(`to ${path}$`));
  });

  it("ignores values that are not ours", async () => {
    await send("nonsense");
    await send("page", "", "//evil.example");
    expect(set).not.toHaveBeenCalled();
  });
});

describe("switching views with a saved place", () => {
  it("returns to the saved Look Closer question", async () => {
    place = "session-01.look-closer.3";
    await expect(send("steps", "look-closer")).rejects.toThrow(`to ${path}?step=look-closer&q=3`);
  });

  it("uses no question saved for another session or section", async () => {
    for (const other of ["session-02.look-closer.3", "session-01.conditions.1"]) {
      place = other;
      await expect(send("steps", "look-closer")).rejects.toThrow(/step=look-closer$/);
    }
  });

  it("opens one page at the saved section when switching from the intro", async () => {
    place = "session-01.conditions.1";
    await expect(send("page")).rejects.toThrow(`to ${path}#conditions`);
    await expect(send("steps")).rejects.toThrow(new RegExp(`to ${path}$`));
  });
});
