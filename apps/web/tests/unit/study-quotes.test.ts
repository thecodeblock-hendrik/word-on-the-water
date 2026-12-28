import { describe, expect, it } from "vitest";

import { quotedRefs, quoteProblems } from "@/lib/studies/quotes";

describe("quotedRefs", () => {
  it("counts each verse once, including ranges", () => {
    const text = '(Mark 1:2, ESV) (Mark 1:2, ESV) (Mark 2:3–5, ESV) ref: "Mark 4:1"';
    expect(quotedRefs("Mark", text)).toEqual(new Set(["1:2", "2:3", "2:4", "2:5", "4:1"]));
  });

  it("ignores references that quote nothing", () => {
    expect(quotedRefs("Mark", "Read Mark 1:1–45 and (1:15).")).toEqual(new Set());
  });
});

describe("quoteProblems", () => {
  const within = { verses: 100, bookVerses: 600, quotedWords: 10, totalWords: 100 };

  it("passes inside the limits", () => {
    expect(quoteProblems(within)).toEqual([]);
  });

  it.each([
    [{ verses: 501, bookVerses: 2000 }, /500/],
    [{ verses: 301 }, /half/],
    [{ quotedWords: 25 }, /25%/],
  ])("reports %o", (change, message) => {
    expect(quoteProblems({ ...within, ...change }).join()).toMatch(message);
  });
});
