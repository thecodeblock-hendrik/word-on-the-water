import type { Block, TextBlock } from "../bible/types.ts";

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

/** Collects a chapter's blocks and verse runs as the parser meets them, in reading order. */
export function chapterBuilder() {
  const blocks: Block[] = [];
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

  function close() {
    if (open?.runs.length) {
      for (const run of open.runs) run.text = tidy(run.text);
      add(open);
    }
    open = null;
  }

  return {
    close,

    /** Starts a paragraph or a line of poetry, ending the one before. */
    start(kind: TextBlock["kind"], indent: number) {
      close();
      open = { kind, indent, runs: [] };
    },

    write(text: string) {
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
    },

    verse(number: number) {
      verse = number;
      numbered = true;
    },

    endStanza() {
      stanzaEnded = true;
    },

    heading(kind: "heading" | "title" | "label", words: string) {
      close();
      const text = tidy(words);
      if (text) add(kind === "heading" ? { kind, level: 2, text } : { kind, text });
    },

    /** The blocks, once everything has been read. */
    finish() {
      close();
      if (verse === null) throw new Error("The passage has no verses.");
      return blocks;
    },
  };
}
