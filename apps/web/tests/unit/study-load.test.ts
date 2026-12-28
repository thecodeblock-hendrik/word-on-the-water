import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { loadStudy, sessionLabel } from "@/lib/studies/load";

import { HEADINGS, sessionSource, STUDY_YML } from "./study-fixture";

const GOOD = {
  "study.yml": STUDY_YML,
  "session-01.md": sessionSource("session-01", { next: "session-02" }),
  "session-02.md": sessionSource("session-02", { n: "2" }),
};

function studyDir(files: Record<string, string>): string {
  const dir = join(mkdtempSync(join(tmpdir(), "study-")), "a-study");
  mkdirSync(dir);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

const load = (changes: Record<string, string>) => () =>
  loadStudy(studyDir({ ...GOOD, ...changes }));

describe("loadStudy", () => {
  it("loads the sessions in the study's order with their sections", () => {
    const study = load({})();
    expect(study.sessions.map((s) => s.meta.id)).toEqual(["session-01", "session-02"]);
    expect(study.sessions[0].sections.map((s) => s.heading)).toEqual(HEADINGS);
  });

  it("names the file and the field when a header is wrong", () => {
    const bad = sessionSource("session-02", { n: "2", extra: "colour: blue" });
    expect(load({ "session-02.md": bad })).toThrow(/session-02[\s\S]*colour/);
  });

  it("names a missing section", () => {
    const headings = HEADINGS.filter((h) => h !== "Pray");
    const bad = sessionSource("session-02", { n: "2", headings });
    expect(load({ "session-02.md": bad })).toThrow(/session-02[\s\S]*Missing section "Pray"/);
  });

  it("rejects a session file the study does not list", () => {
    expect(load({ "session-03.md": sessionSource("session-03") })).toThrow(/session-03/);
  });

  it("rejects sets that do not match the session list", () => {
    const yml = STUDY_YML.replace("[session-01, session-02]", "[session-01]");
    expect(load({ "study.yml": yml })).toThrow(/sets/);
  });

  it("rejects a next that is not the following session", () => {
    const bad = sessionSource("session-01", { next: "session-09" });
    expect(load({ "session-01.md": bad })).toThrow(/session-01[\s\S]*next/);
  });

  it("rejects a title that differs from the study's list", () => {
    const bad = sessionSource("session-02", { n: "2" }).replace("Title 2", "Other");
    expect(load({ "session-02.md": bad })).toThrow(/session-02[\s\S]*title/);
  });
});

describe("sessionLabel", () => {
  it("marks the last session", () => {
    const study = load({})();
    expect(sessionLabel(study, "session-01")).toBe("Session 1");
    expect(sessionLabel(study, "session-02")).toBe("Session 2 (the last)");
  });
});
