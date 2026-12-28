import { describe, expect, it } from "vitest";

import { loadStudy, sessionLabel, STUDIES_DIR } from "@/lib/studies/load";
import { join } from "node:path";

const study = loadStudy(join(STUDIES_DIR, "who-then-is-this"));

describe("Who Then Is This?", () => {
  it("has all 17 sessions in five sets", () => {
    expect(study.sessions).toHaveLength(17);
    expect(study.meta.sets).toHaveLength(5);
    expect(sessionLabel(study, "session-16")).toBe("Session 16 (the last)");
  });

  it("keeps reviewer notes out of the published files", () => {
    const text = study.sessions.flatMap((s) => s.sections.map((x) => x.markdown)).join("\n");
    expect(text).not.toMatch(/Reviewer checks|awaiting review|Related devotional/);
  });

  it("links only devotionals that exist", () => {
    const linked = study.sessions.flatMap((s) => s.meta.relatedDevotional ?? []);
    expect(linked).toEqual([
      "wind-and-sea-01-who-then-is-this",
      "wind-and-sea-02-paddling-into-the-wind",
    ]);
  });
});
