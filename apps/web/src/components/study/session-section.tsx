import type { ReactNode } from "react";

import { AnswerBox } from "@/components/study/answer-box";
import { InlineMarkdown } from "@/components/inline-markdown";
import { studyBlocks } from "@/lib/studies/blocks";
import { answerId, THINK } from "@/lib/studies/questions";
import { sectionId } from "@/lib/studies/steps";

/**
 * One section of a session: its heading, its text and anything extra under it. "Think about it"
 * paragraphs and the Look Closer questions have answer boxes.
 */
export function SessionSection({
  study,
  session,
  heading,
  markdown,
  hidden,
  question,
  children,
}: {
  study: string;
  session: string;
  heading: string;
  markdown: string;
  hidden?: boolean;
  /** Show only this question of a numbered list (the step view). */
  question?: number;
  children?: ReactNode;
}) {
  const id = sectionId(heading);
  const answer = (part: string) => answerId(session, id, part);
  return (
    <section id={id} hidden={hidden} aria-labelledby={`${id}-h`} className="grid scroll-mt-4 gap-3">
      <h2
        id={`${id}-h`}
        tabIndex={-1}
        className="font-display text-[1.15rem] font-semibold uppercase tracking-[.2em] text-accent-ink focus-visible:outline-none!"
      >
        {heading}
      </h2>
      {studyBlocks(markdown).map((block, i) => {
        if ("text" in block) {
          const text = <InlineMarkdown>{block.text}</InlineMarkdown>;
          if (block.kind === "quote") {
            return (
              <blockquote key={i} className="border-l-[3px] border-accent pl-4 font-serif italic">
                {text}
              </blockquote>
            );
          }
          return block.text.startsWith(THINK) ? (
            <AnswerBox key={i} study={study} id={answer(`${i}`)}>
              {text}
            </AnswerBox>
          ) : (
            <p key={i}>{text}</p>
          );
        }
        if (block.kind === "bullets") {
          return (
            <ul key={i} className="grid list-disc gap-2 pl-5">
              {block.items.map((item) => (
                <li key={item}>
                  <InlineMarkdown>{item}</InlineMarkdown>
                </li>
              ))}
            </ul>
          );
        }
        const one = question !== undefined;
        return (
          <ol key={i} className={`grid gap-4 ${one ? "" : "list-decimal pl-5"}`}>
            {block.items.map((item, n) => (
              <li key={item} hidden={one && n !== question}>
                <AnswerBox study={study} id={answer(`${i}.${n}`)}>
                  <InlineMarkdown>{item}</InlineMarkdown>
                </AnswerBox>
              </li>
            ))}
          </ol>
        );
      })}
      {children}
    </section>
  );
}
