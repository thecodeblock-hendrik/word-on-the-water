import { type DefaultTreeAdapterTypes, parseFragment } from "parse5";

import { BOOKS } from "../bible/books.ts";
import type { Block, ChapterData, TextBlock } from "../bible/types.ts";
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
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Turns the API's HTML for one chapter into our own chapter shape. Only text is taken from it.
 * Unknown markup keeps its words and is listed in `unknown`; wrong or missing verses throw.
 */
export function parseEsv(html: string, { book, chapter }: { book: string; chapter: number }) {
  const bookNumber = BOOKS.findIndex((b) => b.slug === book) + 1;
  const blocks: Block[] = [];
  const unknown = new Set<string>();
  let open: TextBlock | null = null;
  let verse: number | null = null;
  let numbered = false; // The next words are the first of their verse.
  let stanzaEnded = false;

  function add(block: Block) {
    if (stanzaEnded && block.kind === "poetry" && blocks.at(-1)?.kind === "poetry") {
      blocks.push({ kind: "break" });
    }
    stanzaEnded = false;
    blocks.push(block);
  }

  function write(text: string) {
    if (!text.trim()) {
      const last = open?.runs.at(-1);
      if (last) last.text += " ";
      return;
    }
    // Words outside any paragraph or line are kept in a paragraph of their own.
    open ??= { kind: "paragraph", indent: 0, runs: [] };
    const last = open.runs.at(-1);
    if (last && !numbered) last.text += text;
    else open.runs.push({ verse, end: null, start: numbered, text });
    numbered = false;
  }

  function close() {
    if (open?.runs.length) {
      for (const run of open.runs) run.text = tidy(run.text);
      add(open);
    }
    open = null;
  }

  function textBlock(kind: TextBlock["kind"], indent: number, node: Element) {
    close();
    open = { kind, indent, runs: [] };
    walk(node.childNodes);
    close();
  }

  function setVerse(node: Element) {
    const id = VERSE_ID.exec(attr(node, "id") ?? "");
    if (!id || Number(id[1]) !== bookNumber || Number(id[2]) !== chapter) {
      throw new Error("A verse number is missing or belongs to another chapter.");
    }
    verse = Number(id[3]);
    numbered = true;
  }

  /** All the words inside a node, with the divine name in capitals. */
  function words(node: Element): string {
    const inner = node.childNodes
      .map((child) => ("value" in child ? child.value : "attrs" in child ? words(child) : ""))
      .join("");
    return classesOf(node).includes("divine-name") ? inner.toUpperCase() : inner;
  }

  function note(node: Element) {
    const classes = classesOf(node);
    if (KNOWN_TAGS.has(node.tagName) && classes.every((c) => KNOWN_CLASSES.has(c))) return;
    unknown.add([node.tagName, ...classes].map(markupName).join("."));
  }

  function walk(nodes: Node[]) {
    for (const node of nodes) {
      if ("value" in node) write(node.value);
      else if ("attrs" in node) element(node);
    }
  }

  function element(node: Element) {
    const tag = node.tagName;
    if (tag === "script" || tag === "style") return;
    note(node);
    const classes = classesOf(node);
    if (tag === "h3" || tag === "h4") {
      close();
      const text = tidy(words(node));
      if (!text) return;
      if (tag === "h3") add({ kind: "heading", level: 2, text });
      else add({ kind: classes.includes("psalm-title") ? "title" : "label", text });
    } else if (classes.includes("verse-num") || classes.includes("chapter-num")) {
      setVerse(node);
    } else if (classes.includes("line")) {
      textBlock("poetry", classes.includes("indent") ? 2 : 1, node);
    } else if (classes.includes("end-line-group")) {
      stanzaEnded = true;
    } else if (classes.includes("divine-name")) {
      write(words(node));
    } else if (tag === "br") {
      write(" ");
    } else if (tag === "p" && !classes.includes("block-indent")) {
      textBlock("paragraph", 0, node);
    } else {
      walk(node.childNodes);
    }
  }

  walk(parseFragment(html).childNodes);
  close();
  if (verse === null) throw new Error("The passage has no verses.");

  const data: ChapterData = { version: "esv", book, chapter, blocks };
  return { data, unknown: [...unknown].sort() };
}
