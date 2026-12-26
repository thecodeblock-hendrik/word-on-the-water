import { describe, expect, it } from "vitest";

import { hideForGood, hideForVisit, isHidden, isInAppBrowser, isIos } from "@/lib/install/notice";

function memory(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as Storage;
}

const blocked = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
} as unknown as Storage;

describe("the stored choice", () => {
  it("is not hidden before a choice", () => {
    expect(isHidden(memory(), memory())).toBe(false);
  });

  it("hides for this visit only after closing", () => {
    const device = memory();
    const visit = memory();
    hideForVisit(visit);
    expect(isHidden(device, visit)).toBe(true);
    expect(isHidden(device, memory())).toBe(false);
  });

  it("stays hidden on later visits once the reader says it is added", () => {
    const device = memory();
    hideForGood(device);
    expect(isHidden(device, memory())).toBe(true);
  });

  it("ignores a damaged value", () => {
    const device = memory();
    device.setItem("install-notice", "nonsense");
    expect(isHidden(device, memory())).toBe(false);
  });

  it("stays hidden when storage is blocked, because a close could not be remembered", () => {
    expect(isHidden(blocked, blocked)).toBe(true);
    expect(() => hideForVisit(blocked)).not.toThrow();
  });
});

describe("the browser", () => {
  const iphone =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
  const android =
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36";
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.0 Safari/605.1.15";

  it("knows an iPhone, and an iPad that says it is a Mac", () => {
    expect(isIos(iphone, 5)).toBe(true);
    expect(isIos(mac, 5)).toBe(true);
    expect(isIos(mac, 0)).toBe(false);
    expect(isIos(android, 5)).toBe(false);
  });

  it("knows the browser inside another app, which cannot add to the home screen", () => {
    expect(isInAppBrowser(`${iphone} Instagram 400.0`)).toBe(true);
    expect(isInAppBrowser(`${iphone} [FBAN/FBIOS]`)).toBe(true);
    expect(isInAppBrowser(android.replace("Android 10; K", "Android 10; K; wv"))).toBe(true);
    expect(isInAppBrowser(iphone)).toBe(false);
    expect(isInAppBrowser(android)).toBe(false);
  });
});
