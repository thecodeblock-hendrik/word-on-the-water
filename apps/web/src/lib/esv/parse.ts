import { type DefaultTreeAdapterTypes, parseFragment } from "parse5";

import { BOOKS } from "../bible/books.ts";
import type { ChapterData } from "../bible/types.ts";
import { chapterBuilder } from "./builder.ts";
import { markupName } from "./markup-name.ts";

type Node = DefaultTreeAdapterTypes.ChildNode;
type Element = DefaultTreeAdapterTypes.Element;

const KNOWN_TAGS = new Set(["p", "h3", "h4", "b", "span", "br"]);
const KNOWN_CLASSES = new Set([
  "starts-chapter",
  "block-indent",
  "line",
  "indent",
  "begin-line-group",
  "end-line-group",
  "psalm-title",
  "psalm-acrostic-title",
  "speaker",
  "chapter-num",
  "verse-num",
  "inline",
  "woc",
  "selah",
  "divine-name",
]);
// A verse number's id is v, book (2), chapter (3), verse (3): "v19023001-1".
const VERSE_ID = /^v(\d{2})(\d{3})(\d{3})(?:-\d+)?$/;

const attr = (node: Element, name: string) => node.attrs.find((a) => a.name === name)?.value;
const classesOf = (node: Element) => (attr(node, "class") ?? "").split(/\s+/).filter(Boolean);

/** All the words inside a node, with the divine name in capitals. */
function words(node: Element): string {
  const inner = node.childNodes
    .map((child) => ("value" in child ? child.value : "attrs" in child ? words(child) : ""))
    .join("");
  return classesOf(node).includes("divine-name") ? inner.toUpperCase() : inner;
}

/** The name of an element we have not met before, or null for the markup we know. */
function unknownName(node: Element): string | null {
  const classes = classesOf(node);
  if (KNOWN_TAGS.has(node.tagName) && classes.every((c) => KNOWN_CLASSES.has(c))) return null;
  return [node.tagName, ...classes].map(markupName).join(".");
}

/**
 * Turns the API's HTML for one chapter into our own chapter shape. Only text is taken from it.
 * Unknown markup keeps its words and is listed in `unknown`; wrong or missing verses throw.
 */
export function parseEsv(html: string, { book, chapter }: { book: string; chapter: number }) {
  const bookNumber = BOOKS.findIndex((b) => b.slug === book) + 1;
  const builder = chapterBuilder();
  const unknown = new Set<string>();

  function verseNumber(node: Element): number {
    const id = VERSE_ID.exec(attr(node, "id") ?? "");
    if (!id || Number(id[1]) !== bookNumber || Number(id[2]) !== chapter) {
      throw new Error("A verse number is missing or belongs to another chapter.");
    }
    return Number(id[3]);
  }

  function walk(nodes: Node[]) {
    for (const node of nodes) {
      if ("value" in node) builder.write(node.value);
      else if ("attrs" in node) element(node);
    }
  }

  function element(node: Element) {
    const tag = node.tagName;
    if (tag === "script" || tag === "style") return;
    const name = unknownName(node);
    if (name) unknown.add(name);
    const classes = classesOf(node);
    const has = (value: string) => classes.includes(value);

    if (tag === "h3") builder.heading("heading", words(node));
    else if (tag === "h4") builder.heading(has("psalm-title") ? "title" : "label", words(node));
    else if (has("verse-num") || has("chapter-num")) builder.verse(verseNumber(node));
    else if (has("end-line-group")) builder.endStanza();
    else if (has("divine-name")) builder.write(words(node));
    else if (tag === "br") builder.write(" ");
    else if (has("line")) {
      builder.start("poetry", has("indent") ? 2 : 1);
      walk(node.childNodes);
      builder.close();
    } else if (tag === "p") {
      // Indented paragraphs hold lines of poetry, which start their own blocks.
      if (has("block-indent")) builder.close();
      else builder.start("paragraph", 0);
      walk(node.childNodes);
      builder.close();
    } else walk(node.childNodes);
  }

  walk(parseFragment(html).childNodes);
  const data: ChapterData = { version: "esv", book, chapter, blocks: builder.finish() };
  return { data, unknown: [...unknown].sort() };
}
