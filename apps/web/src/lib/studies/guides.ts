import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { study as words } from "../../content/study.ts";
import { guideFile, PAPERS, WHOLE_STUDY } from "./guide-names.ts";
import { loadStudy, type Study } from "./load.ts";

const names = ({ sessions }: Study) => [...sessions.map((s) => s.meta.id), WHOLE_STUDY];

/** Every PDF a study should have. */
export const guideFiles = (study: Study) =>
  names(study).flatMap((name) => PAPERS.map((paper) => guideFile(study.meta.slug, name, paper)));

/** A fingerprint of what each guide is made from: its session text, study.yml and cover wording. */
export function guideHashes(dir: string): Record<string, string> {
  const study = loadStudy(dir);
  const read = (file: string) => readFileSync(/* turbopackIgnore: true */ join(dir, file), "utf8");
  const shared = read("study.yml") + JSON.stringify(words.guideCover);
  const sources = study.sessions.map(({ meta }) => [meta.id, read(`${meta.id}.md`)]);
  sources.push([WHOLE_STUDY, sources.map(([, text]) => text).join("")]);
  return Object.fromEntries(
    sources.map(([name, text]) => [
      name,
      createHash("sha256")
        .update(shared + text)
        .digest("hex"),
    ]),
  );
}

/** The guides whose PDFs are missing or were made from older text. */
export function staleGuides(dir: string): string[] {
  const study = loadStudy(dir);
  const downloads = join(dir, "downloads");
  const record = join(downloads, "sources.json");
  const made: Record<string, string> = existsSync(/* turbopackIgnore: true */ record)
    ? JSON.parse(readFileSync(/* turbopackIgnore: true */ record, "utf8"))
    : {};
  const current = guideHashes(dir);
  return names(study).filter(
    (name) =>
      made[name] !== current[name] ||
      PAPERS.some(
        (paper) =>
          !existsSync(
            /* turbopackIgnore: true */ join(downloads, guideFile(study.meta.slug, name, paper)),
          ),
      ),
  );
}
