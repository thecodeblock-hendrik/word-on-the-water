import { describe, expect, it } from "vitest";

import { nextPlace, placeAt, previousPlace, stepQuery } from "@/lib/studies/steps";

describe("steps in the address", () => {
  it("is the intro without a known step", () => {
    expect(placeAt(undefined, undefined, 3)).toBeNull();
    expect(placeAt("nonsense", undefined, 3)).toBeNull();
  });

  it("reads the step and the Look Closer question, kept within range", () => {
    expect(placeAt("conditions", undefined, 3)).toEqual({ step: 2, q: 0 });
    expect(placeAt("look-closer", "2", 3)).toEqual({ step: 3, q: 1 });
    expect(placeAt("look-closer", "9", 3)).toEqual({ step: 3, q: 2 });
    expect(placeAt("look-closer", "x", 3)).toEqual({ step: 3, q: 0 });
    expect(placeAt("the-word", "2", 3)).toEqual({ step: 4, q: 0 });
    expect(stepQuery({ step: 3, q: 1 })).toBe("?step=look-closer&q=2");
    expect(stepQuery({ step: 0, q: 0 })).toBe("?step=the-lineup");
  });

  it("goes through the questions one at a time, forwards and back", () => {
    expect(nextPlace({ step: 2, q: 0 }, 3)).toEqual({ step: 3, q: 0 });
    expect(nextPlace({ step: 3, q: 0 }, 3)).toEqual({ step: 3, q: 1 });
    expect(nextPlace({ step: 3, q: 2 }, 3)).toEqual({ step: 4, q: 0 });
    expect(nextPlace({ step: 6, q: 0 }, 3)).toBeNull();
    expect(previousPlace({ step: 4, q: 0 }, 3)).toEqual({ step: 3, q: 2 });
    expect(previousPlace({ step: 3, q: 1 }, 3)).toEqual({ step: 3, q: 0 });
    expect(previousPlace({ step: 0, q: 0 }, 3)).toBeNull();
  });
});
