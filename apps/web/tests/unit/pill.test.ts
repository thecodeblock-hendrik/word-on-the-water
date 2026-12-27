import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { pillClasses, punchArrowClasses, punchClasses } from "@/components/ui/pill";

const css = readFileSync("src/styles/tokens.css", "utf8");

/** The colours of each block of tokens: light, dark by device and dark by choice. */
const blocks = [...css.matchAll(/:root[^{]*\{([^}]*)\}/g)].map((match) =>
  Object.fromEntries(
    [...match[1].matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]),
  ),
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one: string, two: string): number {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

describe("the on-accent colour", () => {
  it("is set for light, device dark and chosen dark", () => {
    expect(blocks).toHaveLength(3);
    expect(blocks.map((b) => b["on-accent"])).toEqual(["#1d1e2e", "#06151c", "#06151c"]);
  });

  it.each([0, 1, 2])("is readable as small text on the accent (block %i)", (i) => {
    expect(contrast(blocks[i]["on-accent"], blocks[i].accent)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([0, 1, 2])("is readable behind the light punchline text (block %i)", (i) => {
    expect(contrast(blocks[i]["on-deep"], blocks[i]["on-accent"])).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the pill button", () => {
  it("is a round, 44px, accent button with readable text", () => {
    expect(pillClasses()).toMatch(/\brounded-full\b/);
    expect(pillClasses()).toMatch(/\bmin-h-11\b/);
    expect(pillClasses()).toMatch(/\bbg-accent\b/);
    expect(pillClasses()).toMatch(/\btext-on-accent\b/);
  });
});

describe("the punchline button", () => {
  it("is light on the navy phone hero and dark on the orange one from md", () => {
    expect(punchClasses()).toMatch(/(^| )bg-on-deep text-deep( |$)/);
    expect(punchClasses()).toMatch(/\bmd:bg-on-accent md:text-on-deep\b/);
    expect(punchClasses()).toMatch(/\brounded-full\b/);
  });

  it("has a round arrow that swaps colours with it", () => {
    expect(punchArrowClasses()).toMatch(/(^| )bg-accent text-on-accent( |$)/);
    expect(punchArrowClasses()).toMatch(/\bmd:bg-on-deep md:text-deep\b/);
    expect(punchArrowClasses()).toMatch(/\brounded-full\b/);
  });
});
