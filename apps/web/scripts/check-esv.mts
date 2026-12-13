/**
 * Show the structure of the ESV API's markup, so the parser can be written. It prints tag and
 * class names, never the text, and saves nothing.
 *
 *   pnpm check:esv      reads ESV_API_KEY from the root .env; eight requests, two seconds apart
 */
import { readFileSync } from "node:fs";

import { BOOKS } from "../src/lib/bible/books.ts";
import { runCheck } from "../src/lib/esv/check.ts";

const counts: number[][] = JSON.parse(
  readFileSync(new URL("../content/bibles/bsb/counts.json", import.meta.url), "utf8"),
);

const apiKey = process.env.ESV_API_KEY?.trim();
if (!apiKey) {
  console.error("ESV_API_KEY is not set (it is read from the root .env).");
  process.exit(1);
}

await runCheck({
  apiKey,
  apiUrl: process.env.ESV_API_URL || "https://api.esv.org/v3/passage/html/",
  fetch,
  lastVerse: (book, chapter) => counts[BOOKS.findIndex((b) => b.slug === book)][chapter - 1],
  log: console.log,
});
