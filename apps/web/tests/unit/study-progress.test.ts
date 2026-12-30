import { beforeEach, describe, expect, it, vi } from "vitest";

import { markSessionDone } from "@/lib/actions/study-done";
import { parseProgress, progressCookie, upNext } from "@/lib/studies/progress";

const ids = ["session-01", "session-02", "session-03"];

let saved: string | undefined;
let place: string | undefined;
const set = vi.fn();
const remove = vi.fn();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    set,
    delete: remove,
    get: (name: string) => {
      const value = name.startsWith("study-place") ? place : saved;
      return value ? { value } : undefined;
    },
  }),
  headers: async () => new Headers(),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`to ${to}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));

beforeEach(() => {
  saved = undefined;
  place = undefined;
  set.mockClear();
  remove.mockClear();
  vi.stubEnv("STUDIES_ENABLED", "1");
});

describe("progress", () => {
  it("reads the sessions done, in order, and ignores bad values", () => {
    expect(parseProgress(undefined, ids)).toEqual([]);
    expect(parseProgress("session-02.session-01", ids)).toEqual(["session-01", "session-02"]);
    expect(parseProgress("x.session-03.session-03.<script>", ids)).toEqual(["session-03"]);
  });

  it("puts the first session not done up next", () => {
    expect(upNext(ids, [])).toBe("session-01");
    expect(upNext(ids, ["session-01", "session-03"])).toBe("session-02");
    expect(upNext(ids, ids)).toBeUndefined();
  });
});

describe("marking a session done", () => {
  const slug = "who-then-is-this";
  const done = (study: string, session: string) => {
    const data = new FormData();
    data.set("study", study);
    data.set("session", session);
    return markSessionDone(data);
  };

  it("adds it to the cookie and shows the completion screen", async () => {
    saved = "session-01";
    await expect(done(slug, "session-02")).rejects.toThrow(
      `to /studies/${slug}/session-02?step=done`,
    );
    expect(set).toHaveBeenCalledWith(
      progressCookie(slug),
      "session-01.session-02",
      expect.objectContaining({ path: "/", sameSite: "lax" }),
    );
  });

  it("removes the saved place when it is the session in progress", async () => {
    place = "session-02.pray.1";
    await expect(done(slug, "session-02")).rejects.toThrow("step=done");
    expect(remove).toHaveBeenCalledWith(`study-place-${slug}`);
  });

  it("keeps the saved place of another session", async () => {
    place = "session-03.conditions.1";
    await expect(done(slug, "session-02")).rejects.toThrow("step=done");
    expect(remove).not.toHaveBeenCalled();
  });

  it("does nothing for a session or study that does not exist", async () => {
    await done(slug, "session-99");
    await expect(done("nothing", "session-01")).rejects.toThrow("not found");
    vi.stubEnv("STUDIES_ENABLED", "0");
    await expect(done(slug, "session-01")).rejects.toThrow("not found");
    expect(set).not.toHaveBeenCalled();
  });
});
