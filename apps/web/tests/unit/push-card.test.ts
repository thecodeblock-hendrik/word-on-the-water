import { describe, expect, it } from "vitest";

import { isPutOff, putOff } from "@/lib/push/card";

const DAY = 24 * 60 * 60 * 1000;

function storage(): Storage {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  } as Storage;
}

const blocked = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("SecurityError");
  },
} as unknown as Storage;

describe("putting the card off", () => {
  it("keeps it away for 7 days", () => {
    const device = storage();
    expect(isPutOff(device, 0)).toBe(false);
    putOff(device, 1000);
    expect(isPutOff(device, 1000 + 7 * DAY - 1)).toBe(true);
    expect(isPutOff(device, 1000 + 7 * DAY)).toBe(false);
  });

  it("keeps it away where the choice could not be kept", () => {
    expect(() => putOff(blocked)).not.toThrow();
    expect(isPutOff(blocked)).toBe(true);
  });
});
