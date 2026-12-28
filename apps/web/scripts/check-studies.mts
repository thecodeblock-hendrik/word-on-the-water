import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { BOOKS } from "../src/lib/bible/books.ts";
import { staleGuides } from "../src/lib/studies/guides.ts";
import { loadStudy, STUDIES_DIR } from "../src/lib/studies/load.ts";
import { quotedRefs, quoteProblems } from "../src/lib/studies/quotes.ts";

const counts: number[][] = JSON.parse(
  readFileSync(join(process.cwd(), "content/bibles/bsb/counts.json"), "utf8"),
);
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

try {
  for (const entry of readdirSync(STUDIES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(STUDIES_DIR, entry.name);
    const { meta, sessions } = loadStudy(dir);
    const files = readdirSync(dir, { withFileTypes: true })
      .filter((file) => file.isFile())
      .map((file) => readFileSync(join(dir, file.name), "utf8"));
    const text = files.join("\n");
    const quoted = [...text.matchAll(/\*"([^*]+)"\*|ref: "[^"]+", text: "([^"]+)"/g)];
    const book = BOOKS.findIndex((b) => b.name === meta.book);
    const count = {
      verses: quotedRefs(meta.book, text).size,
      bookVerses: counts[book].reduce((a, b) => a + b, 0),
      quotedWords: quoted.reduce((n, m) => n + words(m[1] ?? m[2]), 0),
      totalWords: words(text),
    };
    const problems = quoteProblems(count);
    if (problems.length > 0) throw new Error(`${meta.title}:\n  ${problems.join("\n  ")}`);
    const stale = staleGuides(dir);
    if (stale.length > 0) {
      throw new Error(`Rebuild the PDFs with pnpm make:guides: ${stale.join(", ")}`);
    }
    console.log(
      `${meta.title}: ${sessions.length} sessions, ${count.verses} of ${count.bookVerses} verses ` +
        `quoted, ${((100 * count.quotedWords) / count.totalWords).toFixed(1)}% of the words.`,
    );
  }
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
