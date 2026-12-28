// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { deleteAnswers, readAnswers, saveAnswer } from "@/lib/studies/answers";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("answers kept on the device", () => {
  it("saves and reads back, one study apart from another", () => {
    expect(saveAnswer("a", "session-01:pray:0", "one")).toBe(true);
    saveAnswer("a", "session-01:pray:1", "two");
    expect(readAnswers("a")).toEqual({ "session-01:pray:0": "one", "session-01:pray:1": "two" });
    expect(readAnswers("b")).toEqual({});
  });

  it("deletes them all for one study", () => {
    saveAnswer("a", "x", "one");
    saveAnswer("b", "x", "two");
    expect(deleteAnswers("a")).toBe(true);
    expect(readAnswers("a")).toEqual({});
    expect(readAnswers("b")).toEqual({ x: "two" });
  });

  it.each(["not json", "[1]", "null", '{"x":5}'])("treats damaged data (%s) as empty", (data) => {
    localStorage.setItem("wotw-study-answers:a", data);
    expect(readAnswers("a")).toEqual({});
  });

  it("says so when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(saveAnswer("a", "x", "one")).toBe(false);
  });

  it("reads nothing and saves nothing when storage is blocked", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    expect(readAnswers("a")).toEqual({});
    expect(saveAnswer("a", "x", "one")).toBe(false);
  });
});
