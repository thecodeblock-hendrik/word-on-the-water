import type { Book } from "../bible/books.ts";
import { ESV_URL } from "../scripture.ts";

/** The chapter on esv.org. A one-chapter book goes without a number, which would be read as a verse. */
export function esvPassageUrl(book: Book, chapter: number): string {
  const reference = book.chapters === 1 ? book.name : `${book.name} ${chapter}`;
  return `${ESV_URL}/${reference.replaceAll(" ", "+")}/`;
}
