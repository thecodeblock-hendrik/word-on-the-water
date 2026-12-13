import { BOOKS } from "../bible/books.ts";

export type ChapterRequest = { book: string; chapter: number; lastVerse: number };

const OPTIONS = {
  "include-headings": "true",
  "include-subheadings": "true",
  "include-verse-numbers": "true",
  "include-footnotes": "false",
  "include-crossrefs": "false",
  "include-passage-references": "false",
  "include-audio-link": "false",
  "include-short-copyright": "false",
  "include-css-link": "false",
  "inline-styles": "false",
};

/**
 * The API request for one whole chapter. The passage is asked for by verse ids (BBCCCVVV), so a
 * one-chapter book such as Jude is never read as a verse number.
 */
export function passageRequest(apiUrl: string, apiKey: string, request: ChapterRequest) {
  const book = BOOKS.findIndex((b) => b.slug === request.book) + 1;
  const id = (verse: number) =>
    `${book}${String(request.chapter).padStart(3, "0")}${String(verse).padStart(3, "0")}`.padStart(
      8,
      "0",
    );
  const url = new URL(apiUrl);
  url.search = new URLSearchParams({
    q: `${id(1)}-${id(request.lastVerse)}`,
    ...OPTIONS,
  }).toString();
  return { url, headers: { Authorization: `Token ${apiKey}` } };
}
