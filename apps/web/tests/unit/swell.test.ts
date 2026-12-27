import { describe, expect, it } from "vitest";

import { smoothPath, swellHeight, wavePath } from "@/lib/devotionals/swell";

describe("the swell drawings", () => {
  it("repeats its heights for a long series", () => {
    expect(swellHeight(7)).toBe(swellHeight(1));
  });

  it("draws a level curve from point to point", () => {
    expect(
      smoothPath([
        [0, 10],
        [100, 50],
      ]),
    ).toBe("M0 10C50 10 50 50 100 50");
  });

  it("draws a wave that fills the width of its box", () => {
    expect(wavePath(40)).toMatch(/^M0 92V78C.*100 78V92Z$/);
  });
});
