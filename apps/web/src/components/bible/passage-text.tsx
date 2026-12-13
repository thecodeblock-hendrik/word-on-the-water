import { Fragment } from "react";

import type { Block, Run } from "@/lib/bible/types";

// A paragraph indents its first line. Poetry and list lines hang: the first line sits at its level
// and a wrapped line sits 1.5rem further in, so a wrapped line is never mistaken for a new line.
const INDENT = ["", "pl-6", "pl-12", "pl-[4.5rem]"];
const HANG = ["", "pl-12 -indent-6", "pl-[4.5rem] -indent-6", "pl-24 -indent-6"];
const level = (steps: string[], n: number) => steps[Math.min(n, steps.length - 1)];

/** The divine name in small capitals: "LORD" reads and copies as "Lord", styled as in print. */
function Words({ text, smallCapsName }: { text: string; smallCapsName: boolean }) {
  if (!smallCapsName) return text;
  return text.split(/\b(LORD|GOD)\b/).map((part, i) =>
    i % 2 ? (
      <span key={i} data-small-caps className="[font-variant-caps:small-caps]">
        {part[0] + part.slice(1).toLowerCase()}
      </span>
    ) : (
      part
    ),
  );
}

function Runs({ runs, smallCapsName }: { runs: Run[]; smallCapsName: boolean }) {
  return runs.map((run, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {run.start && (
        <sup className="mr-1 font-ui text-[.7rem] font-semibold text-accent-ink">
          {run.end ? `${run.verse}-${run.end}` : run.verse}
        </sup>
      )}
      <Words text={run.text} smallCapsName={smallCapsName} />
    </Fragment>
  ));
}

function Line({ block, smallCapsName }: { block: Block; smallCapsName: boolean }) {
  const words = "text" in block && <Words text={block.text} smallCapsName={smallCapsName} />;
  switch (block.kind) {
    case "heading": {
      const className =
        "mt-8 font-display font-semibold uppercase tracking-[.06em] text-accent-ink first:mt-0";
      return block.level === 1 ? (
        <h2 className={`${className} text-[1.5rem]`}>{words}</h2>
      ) : block.level === 2 ? (
        <h3 className={`${className} text-[1.2rem]`}>{words}</h3>
      ) : (
        <h4 className={`${className} text-[1rem]`}>{words}</h4>
      );
    }
    case "title":
      return <p className="mt-4 font-ui text-[.95rem] italic text-muted first:mt-0">{words}</p>;
    case "label":
      return (
        <p className="mt-4 font-display text-[.95rem] font-semibold uppercase tracking-[.12em] text-accent-ink first:mt-0">
          {words}
        </p>
      );
    case "break":
      return <div data-break aria-hidden="true" className="h-4" />;
    case "poetry":
      return (
        <p className={`mt-0 ${level(HANG, block.indent)}`}>
          <Runs runs={block.runs} smallCapsName={smallCapsName} />
        </p>
      );
    case "list":
      return (
        <p className={`mt-1 ${level(HANG, block.indent)}`}>
          <Runs runs={block.runs} smallCapsName={smallCapsName} />
        </p>
      );
    case "paragraph":
      return (
        <p className={`mt-4 first:mt-0 ${level(INDENT, block.indent)}`}>
          <Runs runs={block.runs} smallCapsName={smallCapsName} />
        </p>
      );
  }
}

/** The text of a passage: headings, paragraphs, poetry and verse numbers, with no inline styles. */
export function PassageText({
  blocks,
  smallCapsName = false,
}: {
  blocks: Block[];
  smallCapsName?: boolean;
}) {
  return (
    <>
      {blocks.map((block, i) => (
        <Line key={i} block={block} smallCapsName={smallCapsName} />
      ))}
    </>
  );
}
