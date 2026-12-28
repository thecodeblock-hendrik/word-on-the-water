import { describe, expect, it } from "vitest";

import { navLinks } from "@/components/layout/nav-links";

const labels = (...flags: [boolean, boolean, boolean]) => navLinks(...flags).map((l) => l.label);

describe("the Bible study menu link", () => {
  it("is there only while studies are on, after Bible and before Videos", () => {
    expect(labels(true, true, false)).not.toContain("Bible study");
    expect(labels(true, true, true).slice(1, 5)).toEqual([
      "Devotionals",
      "Bible",
      "Bible study",
      "Videos",
    ]);
    expect(labels(false, false, true)[2]).toBe("Bible study");
    expect(navLinks(false, false, true)[2]).toMatchObject({ href: "/studies", match: "/studies" });
  });
});
