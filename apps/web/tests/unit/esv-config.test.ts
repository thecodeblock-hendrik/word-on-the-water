import { describe, expect, it } from "vitest";

import { bibleVersions, esvConfig } from "@/lib/esv/config";

const on = { ESV_ENABLED: "1", ESV_API_KEY: "test-key" };

describe("esvConfig", () => {
  it("is off without the flag, without a key and with a blank key", () => {
    expect(esvConfig({})).toBeNull();
    expect(esvConfig({ ESV_API_KEY: "test-key" })).toBeNull();
    expect(esvConfig({ ...on, ESV_ENABLED: "0" })).toBeNull();
    expect(esvConfig({ ESV_ENABLED: "1" })).toBeNull();
    expect(esvConfig({ ...on, ESV_API_KEY: "  " })).toBeNull();
  });

  it("is on with both, and asks Crossway unless a test says otherwise", () => {
    expect(esvConfig(on)).toEqual({
      apiKey: "test-key",
      apiUrl: "https://api.esv.org/v3/passage/html/",
    });
    expect(esvConfig({ ...on, ESV_API_URL: "http://localhost:3101/esv/" })?.apiUrl).toBe(
      "http://localhost:3101/esv/",
    );
  });
});

describe("bibleVersions", () => {
  const esv = (env: Record<string, string>) => bibleVersions(env).find((v) => v.id === "esv")!;

  it("turns the ESV on only when it is configured", () => {
    expect(esv({}).enabled).toBe(false);
    expect(esv(on).enabled).toBe(true);
  });
});
