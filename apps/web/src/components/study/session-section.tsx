import type { ReactNode } from "react";

import { InlineMarkdown } from "@/components/inline-markdown";
import { studyBlocks } from "@/lib/studies/blocks";

export const sectionId = (heading: string) => heading.toLowerCase().replaceAll(" ", "-");

/** One section of a session: its heading, its text and anything extra under it. */
export function SessionSection({
  heading,
  markdown,
  children,
}: {
  heading: string;
  markdown: string;
  children?: ReactNode;
}) {
  const id = sectionId(heading);
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="grid scroll-mt-24 gap-3">
      <h2
        id={`${id}-h`}
        className="font-display text-[1.15rem] font-semibold uppercase tracking-[.2em] text-accent-ink"
      >
        {heading}
      </h2>
      {studyBlocks(markdown).map((block, i) => {
        if ("text" in block) {
          return block.kind === "quote" ? (
            <blockquote key={i} className="border-l-[3px] border-accent pl-4 font-serif italic">
              <InlineMarkdown>{block.text}</InlineMarkdown>
            </blockquote>
          ) : (
            <p key={i}>
              <InlineMarkdown>{block.text}</InlineMarkdown>
            </p>
          );
        }
        const List = block.kind === "numbers" ? "ol" : "ul";
        return (
          <List
            key={i}
            className={`grid gap-2 pl-5 ${block.kind === "numbers" ? "list-decimal" : "list-disc"}`}
          >
            {block.items.map((item) => (
              <li key={item}>
                <InlineMarkdown>{item}</InlineMarkdown>
              </li>
            ))}
          </List>
        );
      })}
      {children}
    </section>
  );
}
