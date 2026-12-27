import { describe, expect, it } from "vitest";

import { swellHeight, wavePath } from "@/lib/devotionals/swell";

describe("the swell drawings", () => {
  it("repeats its heights for a long series", () => {
    expect(swellHeight(7)).toBe(swellHeight(1));
  });

  it("draws a wave that fills the width of its box", () => {
    expect(wavePath(40)).toMatch(/^M0 92V78C.*100 78V92Z$/);
  });
});
