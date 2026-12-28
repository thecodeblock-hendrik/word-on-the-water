import { describe, expect, it } from "vitest";

import { studyBlocks } from "@/lib/studies/blocks";

describe("studyBlocks", () => {
  it("tells paragraphs, quotes and both lists apart", () => {
    expect(
      studyBlocks("One\nline.\n\n> Amen.\n\n1. First\n2. Second\n\n- **Next:** more\n- last"),
    ).toEqual([
      { kind: "paragraph", text: "One line." },
      { kind: "quote", text: "Amen." },
      { kind: "numbers", items: ["First", "Second"] },
      { kind: "bullets", items: ["**Next:** more", "last"] },
    ]);
  });

  it("ends a paragraph where a list starts straight under it", () => {
    expect(studyBlocks("**Extra questions:**\n- One\n- Two")).toEqual([
      { kind: "paragraph", text: "**Extra questions:**" },
      { kind: "bullets", items: ["One", "Two"] },
    ]);
  });
});
