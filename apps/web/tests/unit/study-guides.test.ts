import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/studies/[slug]/downloads/[file]/route";
import { guideFiles, guideHashes, staleGuides } from "@/lib/studies/guides";
import { loadStudy, STUDIES_DIR } from "@/lib/studies/load";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));

const real = join(STUDIES_DIR, "who-then-is-this");

afterEach(() => vi.unstubAllEnvs());

describe("the group guide files", () => {
  it("are one per session and one for the study, in both paper sizes", () => {
    const files = guideFiles(loadStudy(real));
    expect(files).toHaveLength(36);
    expect(files).toContain("who-then-is-this-session-14a-a4.pdf");
    expect(files).toContain("who-then-is-this-study-letter.pdf");
  });

  it("are all committed and up to date (rebuild with pnpm make:guides)", () => {
    expect(staleGuides(real)).toEqual([]);
  });

  describe("after an edit", () => {
    let dir: string;
    beforeEach(() => {
      dir = join(mkdtempSync(join(tmpdir(), "guides-")), "who-then-is-this");
      cpSync(real, dir, { recursive: true });
      writeFileSync(join(dir, "downloads/sources.json"), JSON.stringify(guideHashes(dir)));
    });
    afterEach(() => rmSync(join(dir, ".."), { recursive: true }));

    it("names the guides to rebuild", () => {
      expect(staleGuides(dir)).toEqual([]);
      const session = join(dir, "session-03.md");
      writeFileSync(session, readFileSync(session, "utf8").replace("## Pray", "## Pray\n\nMore."));
      expect(staleGuides(dir)).toEqual(["session-03", "study"]);
    });

    it("notices a missing PDF", () => {
      rmSync(join(dir, "downloads/who-then-is-this-session-02-a4.pdf"));
      expect(staleGuides(dir)).toEqual(["session-02"]);
    });
  });
});

describe("the download route", () => {
  const get = (file: string, slug = "who-then-is-this") =>
    GET(new Request("http://x"), { params: Promise.resolve({ slug, file }) });

  it("sends the PDF as a download while studies are on", async () => {
    vi.stubEnv("STUDIES_ENABLED", "1");
    const response = await get("who-then-is-this-session-01-a4.pdf");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="who-then-is-this-session-01-a4.pdf"',
    );
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });

  it("finds nothing else", async () => {
    vi.stubEnv("STUDIES_ENABLED", "1");
    for (const file of ["sources.json", "../study.yml", "nothing.pdf"]) {
      await expect(get(file), file).rejects.toThrow("not found");
    }
    await expect(get("x.pdf", "nothing")).rejects.toThrow("not found");
    vi.stubEnv("STUDIES_ENABLED", "0");
    await expect(get("who-then-is-this-session-01-a4.pdf")).rejects.toThrow("not found");
  });
});
