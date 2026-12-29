import { describe, expect, it } from "vitest";

import { swellBars, swellHeight, wavePath } from "@/lib/devotionals/swell";

describe("the swell drawings", () => {
  it("repeats its heights for a long series", () => {
    expect(swellHeight(7)).toBe(swellHeight(1));
  });

  it("draws a wave that fills the width of its box", () => {
    expect(wavePath(40)).toMatch(/^M0 92V78C.*100 78V92Z$/);
  });
});

describe("the season's swell", () => {
  const season = (weeks: number) =>
    Array.from({ length: weeks }, (_, i) => swellBars(i + 1, weeks)).flat();

  it("gives each week six bars that stay inside the chart", () => {
    for (const weeks of [1, 5, 13]) {
      expect(swellBars(1, weeks)).toHaveLength(6);
      for (const height of season(weeks)) expect(height > 0 && height <= 100).toBe(true);
    }
  });

  it("is one swell: it flows from week to week, builds to a peak and eases off", () => {
    const bars = season(5);
    const steps = bars.slice(1).map((height, i) => Math.abs(height - bars[i]));
    expect(Math.max(...steps)).toBeLessThan(12);
    const peak = bars.indexOf(Math.max(...bars));
    expect(peak).toBeGreaterThan(bars.length / 2);
    expect(peak).toBeLessThan(bars.length - 3);
    expect(Math.max(...bars) - bars[0]).toBeGreaterThan(50);
    expect(Math.max(...bars) - bars.at(-1)!).toBeGreaterThan(20);
  });
});
