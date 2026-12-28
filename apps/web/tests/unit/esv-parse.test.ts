import { describe, expect, it } from "vitest";

import { parseEsv } from "@/lib/esv/parse";
import { selectVerses } from "@/lib/bible/passage";

// Invented text in the markup the API sends (docs/archive/esv_build.md, step 2).
const num = (verse: number, book = 19, chapter = 23, kind = "verse-num inline") =>
  `<b class="${kind}" id="v${String(book).padStart(2, "0")}${String(chapter).padStart(3, "0")}${String(verse).padStart(3, "0")}-1">${verse}&nbsp;</b>`;
const first = num(1, 19, 23, "chapter-num");

const psalm = (html: string) => parseEsv(html, { book: "psalms", chapter: 23 });
const blocks = (html: string) => psalm(html).data.blocks;
const run = (verse: number | null, start: boolean, text: string) => ({
  verse,
  end: null,
  start,
  text,
});

describe("parseEsv: prose", () => {
  it("numbers verses from their ids, verse 1 from the chapter number", () => {
    const html = `<p id="p19023001_01-1" class="starts-chapter">${first}Red kite.  ${num(2)}<span class="woc">Blue</span> jay. </p>`;
    expect(psalm(html).data).toEqual({
      version: "esv",
      book: "psalms",
      chapter: 23,
      blocks: [
        {
          kind: "paragraph",
          indent: 0,
          runs: [run(1, true, "Red kite."), run(2, true, "Blue jay.")],
        },
      ],
    });
  });

  it("keeps a skipped verse skipped and drops empty paragraphs", () => {
    const result = blocks(`<p>${first}One ${num(3)}Three</p><p></p><p id="p1"> </p>`);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ runs: [{ verse: 1 }, { verse: 3 }] });
  });

  it("carries a verse into the next paragraph without numbering it again", () => {
    expect(blocks(`<p>${first}Owl</p><p>hoots</p>`)[1]).toMatchObject({
      runs: [run(1, false, "hoots")],
    });
  });
});

describe("parseEsv: poetry", () => {
  const poem = `
<h3 id="p1">The <span class="divine-name">Lord</span> keeps</h3>
<h4 class="psalm-title" id="p2">A song.</h4>
<p class="block-indent"><span class="begin-line-group"></span>
<span class="line" id="p3">${first}&nbsp;&nbsp;First line</span><br />
<span class="indent line" id="p4">&nbsp;&nbsp;&nbsp;&nbsp;second line <span class="selah">Selah</span></span><br />
<span class="end-line-group"></span>
<span class="begin-line-group"></span>
<span class="line" id="p5">${num(2)}third line</span><br /><span class="end-line-group"></span></p>`;

  it("reads headings, titles, lines at two indents and the space between stanzas", () => {
    expect(blocks(poem)).toEqual([
      { kind: "heading", level: 2, text: "The LORD keeps" },
      { kind: "title", text: "A song." },
      { kind: "poetry", indent: 1, runs: [run(1, true, "First line")] },
      { kind: "poetry", indent: 2, runs: [run(1, false, "second line Selah")] },
      { kind: "break" },
      { kind: "poetry", indent: 1, runs: [run(2, true, "third line")] },
    ]);
  });

  it("reads acrostic and speaker labels", () => {
    const html = `<h4 class="psalm-acrostic-title">Aleph</h4><p class="block-indent"><span class="line">${first}a</span></p><h4 class="speaker">He</h4>`;
    expect(blocks(html).filter((b) => b.kind === "label")).toEqual([
      { kind: "label", text: "Aleph" },
      { kind: "label", text: "He" },
    ]);
  });

  it("keeps lines that a label pushed out of their paragraph", () => {
    const html = `<p class="block-indent"><span class="line">${first}inside</span><br />
<h4 class="speaker">She</h4><span class="line">outside</span><br />
<span class="indent line">${num(2)}also outside</span><br /><span class="end-line-group"></span></p>`;
    expect(blocks(html)).toEqual([
      { kind: "poetry", indent: 1, runs: [run(1, true, "inside")] },
      { kind: "label", text: "She" },
      { kind: "poetry", indent: 1, runs: [run(1, false, "outside")] },
      { kind: "poetry", indent: 2, runs: [run(2, true, "also outside")] },
    ]);
  });

  it("keeps indented paragraphs apart when they have no lines", () => {
    const html = `<p class="block-indent">${first}Ant</p><p class="block-indent">${num(2)}Bee</p><p>Cricket</p>`;
    expect(blocks(html)).toEqual([
      { kind: "paragraph", indent: 0, runs: [run(1, true, "Ant")] },
      { kind: "paragraph", indent: 0, runs: [run(2, true, "Bee")] },
      { kind: "paragraph", indent: 0, runs: [run(2, false, "Cricket")] },
    ]);
  });

  it("works with the verse picker", () => {
    const picked = selectVerses(psalm(poem).data, "2");
    expect(picked).toMatchObject({ range: { from: 2, to: 2 }, lastVerse: 2 });
  });
});

describe("parseEsv: anything else", () => {
  it("keeps the words of unknown markup and names it", () => {
    const { data, unknown } = psalm(
      `<div class="box new"><p>${first}<em>Heron</em> <span class="rare">wades</span></p></div>loose`,
    );
    const text = data.blocks.flatMap((b) => ("runs" in b ? b.runs.map((r) => r.text) : []));
    expect(text.join(" ")).toBe("Heron wades loose");
    expect(unknown).toEqual(["div.box.new", "em", "span.rare"]);
  });

  it("finds nothing unknown in the markup we have seen", () => {
    expect(
      psalm(`<p class="block-indent"><span class="line">${first}a</span></p>`).unknown,
    ).toEqual([]);
  });

  it("gives no text for scripts, styles and comments", () => {
    const [block] = blocks(`<p>${first}a<script>b</script><style>c</style><!-- d --></p>`);
    expect(block).toMatchObject({ runs: [run(1, true, "a")] });
  });

  it("refuses another chapter, another book, a number with no id and no verses at all", () => {
    for (const html of [
      `<p>${num(1, 19, 24)}a</p>`,
      `<p>${num(1, 20, 23)}a</p>`,
      `<p><b class="verse-num">1</b>a</p>`,
      `<p>a</p>`,
      "",
    ]) {
      expect(() => psalm(html), html).toThrow();
    }
  });
});
