import { type DefaultTreeAdapterTypes, parseFragment } from "parse5";

type Node = DefaultTreeAdapterTypes.ChildNode;

// Only names that look like markup are printed; anything else could be text.
const NAME = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/;
const VERSE_ID = /^v\d{2}\d{3}(\d{3})(?:-\d+)?$/;

const named = (value: string) => (NAME.test(value) ? value : "?");

/**
 * Describes the markup of one passage without any of its text: each element path with a count and
 * its attribute names, the shapes of the ids, the verse numbers and the non-ASCII characters.
 */
export function describeMarkup(html: string): string[] {
  const paths = new Map<string, number>();
  const idShapes = new Set<string>();
  const characters = new Set<string>();
  const verses = new Set<number>();

  function walk(nodes: Node[], path: string[]) {
    for (const node of nodes) {
      if ("value" in node) {
        for (const c of node.value) {
          const code = c.codePointAt(0)!;
          if (code > 127) characters.add(`U+${code.toString(16).toUpperCase().padStart(4, "0")}`);
        }
        continue;
      }
      if (!("attrs" in node)) continue;
      const attrs = new Map(node.attrs.map((a) => [a.name, a.value]));
      const classes = (attrs.get("class") ?? "").split(/\s+/).filter(Boolean).map(named).sort();
      const here = [...path, [named(node.tagName), ...classes].join(".")];
      const id = attrs.get("id");
      if (id) {
        idShapes.add(/^[A-Za-z]?[\d_-]+$/.test(id) ? id.replace(/\d/g, "9") : "?");
        const verse = VERSE_ID.exec(id);
        if (verse) verses.add(Number(verse[1]));
      }
      const others = [...attrs.keys()].filter((n) => n !== "class").map(named);
      const hasText = node.childNodes.some((c) => "value" in c && c.value.trim());
      const line = `${here.join(" > ")}${others.length ? ` [${others.sort().join(" ")}]` : ""}${hasText ? " (text)" : ""}`;
      paths.set(line, (paths.get(line) ?? 0) + 1);
      walk(node.childNodes, here);
    }
  }
  walk(parseFragment(html).childNodes, []);

  const numbers = [...verses].sort((a, b) => a - b);
  const last = numbers.at(-1) ?? 0;
  const missing = Array.from({ length: last }, (_, i) => i + 1).filter((n) => !verses.has(n));
  return [
    ...[...paths].map(([line, count]) => `  ${count} x ${line}`),
    `  id shapes: ${[...idShapes].sort().join(", ") || "none"}`,
    `  verses ${numbers[0] ?? 0} to ${last}, missing: ${missing.join(", ") || "none"}`,
    `  non-ASCII characters: ${[...characters].sort().join(", ") || "none"}`,
  ];
}
