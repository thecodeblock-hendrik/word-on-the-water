import { describe, expect, it } from "vitest";

import { dateRange } from "@/lib/devotionals/series-text";

describe("dateRange", () => {
  it("names the months a series ran, and the year", () => {
    expect(dateRange({ first: "2026-11-28", last: "2026-12-26" })).toBe("Nov–Dec 2026");
  });

  it("names one month once", () => {
    expect(dateRange({ first: "2027-01-02", last: "2027-01-30" })).toBe("Jan 2027");
  });

  it("names both years when a series crosses New Year", () => {
    expect(dateRange({ first: "2026-12-12", last: "2027-01-16" })).toBe("Dec 2026–Jan 2027");
  });
});
