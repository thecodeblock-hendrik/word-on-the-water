import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parse as parseYaml } from "yaml";
import type { z } from "zod";

import {
  SECTIONS,
  type SessionMeta,
  sessionSchema,
  type StudyMeta,
  studySchema,
} from "./schema.ts";

export type Section = { heading: string; markdown: string };
export type Session = { meta: SessionMeta; sections: Section[] };
export type Study = { meta: StudyMeta; sessions: Session[] };

export const STUDIES_DIR = join(/* turbopackIgnore: true */ process.cwd(), "content", "studies");

/** Load one study folder and check that study.yml and the session files agree. */
export function loadStudy(dir: string): Study {
  const read = (name: string) => readFileSync(/* turbopackIgnore: true */ join(dir, name), "utf8");
  const slug = basename(dir);
  const meta = check(studySchema, parseYaml(read("study.yml")), `${slug}/study.yml`);
  if (meta.slug !== slug) fail(`${slug}/study.yml`, [`slug must be "${slug}".`]);

  const ids = meta.sessions.map((s) => s.id);
  const inSets = meta.sets.flatMap((s) => s.sessions);
  if (inSets.join() !== ids.join()) {
    fail(`${slug}/study.yml`, ["The sets must list every session once, in order."]);
  }
  for (const name of readdirSync(/* turbopackIgnore: true */ dir)) {
    if (name.endsWith(".md") && !ids.includes(name.slice(0, -3))) {
      fail(`${slug}/${name}`, ["study.yml does not list this session."]);
    }
  }

  const sessions = meta.sessions.map((listed, i) => {
    const where = `${slug}/${listed.id}.md`;
    const session = parseSession(read(`${listed.id}.md`), where);
    const set = meta.sets.find((s) => s.sessions.includes(listed.id))!.n;
    const expected = { ...listed, set, next: ids[i + 1] };
    const wrong = (["id", "n", "title", "set", "next"] as const).filter(
      (key) => session.meta[key] !== expected[key],
    );
    if (wrong.length > 0) {
      fail(
        where,
        wrong.map((key) => `${key} should be ${expected[key] ?? "left out"}.`),
      );
    }
    return session;
  });
  return { meta, sessions };
}

/** "Session 4", or "Session 16 (the last)". */
export function sessionLabel({ sessions }: Study, id: string): string {
  const session = sessions.find((s) => s.meta.id === id)!;
  const last = session === sessions.at(-1) ? " (the last)" : "";
  return `Session ${session.meta.n}${last}`;
}

function parseSession(source: string, where: string): Session {
  const file = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!file) fail(where, ["The file must start with a header block between --- lines."]);
  const meta = check(sessionSchema, parseYaml(file![1]), where);

  const body = file![2];
  const marks = [...body.matchAll(/^## (.+?)\s*$/gm)];
  const sections = marks.map((m, i) => ({
    heading: m[1],
    markdown: body.slice(m.index + m[0].length, marks[i + 1]?.index ?? body.length).trim(),
  }));
  const headings = sections.map((s) => s.heading);
  const missing = SECTIONS.filter((name) => !headings.includes(name));
  if (missing.length > 0 || headings.join() !== SECTIONS.join()) {
    fail(where, [
      ...missing.map((name) => `Missing section "${name}".`),
      `Sections, in order: ${SECTIONS.join(", ")}.`,
    ]);
  }
  return { meta, sections };
}

function check<T>(schema: z.ZodType<T>, value: unknown, where: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    fail(
      where,
      result.error.issues.map((i) => `${i.path.join(".") || "header"}: ${i.message}`),
    );
  }
  return result.data!;
}

function fail(where: string, problems: string[]): never {
  throw new Error(`Study "${where}":\n  ${problems.join("\n  ")}`);
}

/** Every study folder. */
export function loadStudies(dir: string = STUDIES_DIR): Study[] {
  return readdirSync(/* turbopackIgnore: true */ dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => loadStudy(join(dir, e.name)));
}
