import type { SessionMeta } from "./schema.ts";

/**
 * The chapter a session reads, in the Bible reader. A session that shares its chapter with another
 * (14a and 14b) opens at its own verses.
 */
export function readItHref(version: "esv" | "bsb", { n, passage }: SessionMeta): string {
  const [, book, chapter, from, to] = passage.match(/^(\w+) (\d+):(\d+)–(\d+)/)!;
  const verses = /[ab]$/.test(n) ? `?v=${from}-${to}` : "";
  return `/bible/${version}/${book.toLowerCase()}/${chapter}${verses}`;
}
