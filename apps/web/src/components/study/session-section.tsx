import type { ReactNode } from "react";

import { AnswerBox } from "@/components/study/answer-box";
import { InlineMarkdown } from "@/components/inline-markdown";
import { card, cardBand, cardBody } from "@/components/study/study-card";
import { studyBlocks } from "@/lib/studies/blocks";
import { answerId, THINK } from "@/lib/studies/questions";
import { sectionId, STEPS } from "@/lib/studies/steps";

/** A stronger band than the card's own, for the section the reader left off at. */
const hereBand = "bg-[color-mix(in_srgb,var(--accent)_28%,var(--surface))] px-[18px] py-3.5";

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
  here,
  question,
  children,
}: {
  study: string;
  session: string;
  heading: string;
  markdown: string;
  hidden?: boolean;
  /** The section the reader left off at, on the one-page view. */
  here?: boolean;
  /** Show only this question of a numbered list (the step view). */
  question?: number;
  children?: ReactNode;
}) {
  const id = sectionId(heading);
  const answer = (part: string) => answerId(session, id, part);
  // Go Deeper is not one of the seven steps, so it has no number or description.
  const at = STEPS.findIndex((step) => step.id === id);
  return (
    <section
      id={id}
      hidden={hidden}
      aria-labelledby={`${id}-h`}
      className={`scroll-mt-4 ${card} ${here ? "border-[3px]! border-accent!" : ""}`}
    >
      <div className={`flex items-center gap-3 ${here ? hereBand : cardBand}`}>
        {at >= 0 && (
          <span
            aria-hidden="true"
            className={`grid size-[34px] flex-none place-items-center rounded-[11px] font-ui font-bold ${
              here ? "bg-accent text-on-accent" : "bg-surface text-accent-ink"
            }`}
          >
            {at + 1}
          </span>
        )}
        <div className="flex-1">
          {here && (
            <p className="mb-1 inline-block rounded-full bg-accent px-2.5 py-0.5 font-ui text-[11px] font-bold uppercase tracking-[.16em] text-on-accent">
              You are here
            </p>
          )}
          <h2
            id={`${id}-h`}
            tabIndex={-1}
            className={`font-display text-[1.15rem] font-semibold uppercase tracking-[.2em] focus-visible:outline-none! ${
              here ? "text-ink" : "text-accent-ink"
            }`}
          >
            {heading}
          </h2>
          {at >= 0 && (
            <p className={`font-ui text-[13px] ${here ? "text-ink" : "text-muted"}`}>
              {STEPS[at].helper}
            </p>
          )}
        </div>
      </div>
      <div className={cardBody}>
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
      </div>
    </section>
  );
}
