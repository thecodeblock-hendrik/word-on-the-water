import { beforeEach, describe, expect, it, vi } from "vitest";

import { parsePlace, placeCookie, placeHref } from "@/lib/studies/place";
import { savedPlace } from "@/lib/studies/saved-progress";

const ids = ["session-01", "session-02"];

let cookieJar: Record<string, string> = {};
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name in cookieJar ? { value: cookieJar[name] } : undefined),
  }),
}));

beforeEach(() => {
  cookieJar = {};
});

describe("a saved place", () => {
  it("reads the session, the section and the question", () => {
    expect(parsePlace("session-02.look-closer.2", ids)).toEqual({
      session: "session-02",
      section: "look-closer",
      q: 1,
    });
    expect(parsePlace("session-01.go-deeper.1", ids)?.section).toBe("go-deeper");
  });

  it("ignores anything that does not match the study", () => {
    for (const value of [
      undefined,
      "",
      "session-99.conditions.1",
      "session-01.nonsense.1",
      "session-01.for-groups.1",
      "session-01.conditions",
      "session-01.conditions.0",
      "session-01.conditions.x",
      "session-01.conditions.1.extra",
    ]) {
      expect(parsePlace(value, ids), String(value)).toBeNull();
    }
  });

  const place = { session: "session-02", section: "look-closer", q: 1 };

  it("is addressed by step and question in the step view", () => {
    expect(placeHref("a-study", place, "steps")).toBe(
      "/studies/a-study/session-02?step=look-closer&q=2",
    );
    expect(placeHref("a-study", { ...place, section: "go-deeper", q: 0 }, "steps")).toBe(
      "/studies/a-study/session-02?step=pray",
    );
  });

  it("is addressed by section on one page", () => {
    expect(placeHref("a-study", place, "page")).toBe("/studies/a-study/session-02#look-closer");
  });
});

describe("the place read on the server", () => {
  const study = {
    meta: { slug: "a-study" },
    sessions: ids.map((id) => ({ meta: { id } })),
  } as Parameters<typeof savedPlace>[0];

  it("comes from the study's cookie", async () => {
    cookieJar[placeCookie("a-study")] = "session-02.conditions.1";
    expect(await savedPlace(study)).toEqual({ session: "session-02", section: "conditions", q: 0 });
  });

  it("is none for a finished session", async () => {
    cookieJar[placeCookie("a-study")] = "session-02.conditions.1";
    cookieJar["study-progress-a-study"] = "session-02";
    expect(await savedPlace(study)).toBeNull();
  });
});
