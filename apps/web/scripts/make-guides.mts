import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { chromium } from "@playwright/test";

import { guideFile, PAPERS, WHOLE_STUDY } from "../src/lib/studies/guide-names.ts";
import { guideHashes } from "../src/lib/studies/guides.ts";
import { loadStudy, STUDIES_DIR } from "../src/lib/studies/load.ts";

/**
 * Prints every group guide to PDF in Dawn patrol (light), A4 and US Letter, into each study's
 * downloads folder, and records what they were made from. It reads a running production build:
 * start it with STUDIES_ENABLED=1 and ESV_ENABLED=0, then run `pnpm make:guides`
 * (BASE_URL defaults to http://localhost:3100).
 */
const base = process.env.BASE_URL ?? "http://localhost:3100";
const margin = { top: "14mm", bottom: "16mm", left: "14mm", right: "14mm" };
const footer = `<div style="width:100%;text-align:center;font:9px sans-serif;color:#666">
  wordonthewater.net · page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`;

const browser = await chromium.launch();
const context = await browser.newContext({ colorScheme: "light" });
await context.addCookies([{ name: "theme", value: "light", url: base }]);
const page = await context.newPage();

for (const entry of await readdir(STUDIES_DIR, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const dir = join(STUDIES_DIR, entry.name);
  const { meta, sessions } = loadStudy(dir);
  const out = join(dir, "downloads");
  await mkdir(out, { recursive: true });
  for (const name of [...sessions.map((s) => s.meta.id), WHOLE_STUDY]) {
    const path = name === WHOLE_STUDY ? "guide" : `${name}/guide`;
    const url = `${base}/studies/${meta.slug}/${path}`;
    const response = await page.goto(url, { waitUntil: "networkidle" });
    if (!response?.ok()) throw new Error(`${url} returned ${response?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    for (const paper of PAPERS) {
      await page.pdf({
        path: join(out, guideFile(meta.slug, name, paper)),
        format: paper === "a4" ? "A4" : "Letter",
        margin,
        printBackground: true,
        tagged: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: footer,
      });
    }
    console.log(`${meta.slug}: ${name}`);
  }
  await writeFile(join(out, "sources.json"), `${JSON.stringify(guideHashes(dir), null, 2)}\n`);
}
await browser.close();
