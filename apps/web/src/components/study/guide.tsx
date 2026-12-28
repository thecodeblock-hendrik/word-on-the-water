import { InlineMarkdown } from "@/components/inline-markdown";
import { study as words } from "@/content/study";
import { ESV_LIMITS, ESV_NOTICE, ESV_URL } from "@/lib/scripture";
import { type StudyBlock, studyBlocks } from "@/lib/studies/blocks";
import type { Session, Study } from "@/lib/studies/load";
import { THINK } from "@/lib/studies/questions";
import { STEPS } from "@/lib/studies/steps";

const lines = (
  <div data-lines aria-hidden="true" className="grid break-inside-avoid gap-8 pb-2 pt-8">
    <span className="border-b border-line" />
    <span className="border-b border-line" />
  </div>
);

function Block({ block, writing }: { block: StudyBlock; writing: boolean }) {
  if ("items" in block) {
    const List = block.kind === "numbers" ? "ol" : "ul";
    return (
      <List
        className={`space-y-1.5 pl-5 ${block.kind === "numbers" ? "list-decimal" : "list-disc"}`}
      >
        {block.items.map((item) => (
          <li key={item} className="break-inside-avoid">
            <InlineMarkdown>{item}</InlineMarkdown>
            {writing && block.kind === "numbers" && lines}
          </li>
        ))}
      </List>
    );
  }
  const text = <InlineMarkdown>{block.text}</InlineMarkdown>;
  if (block.kind === "quote") {
    return <blockquote className="border-l-[3px] border-accent pl-4 italic">{text}</blockquote>;
  }
  return (
    <div className="break-inside-avoid">
      <p>{text}</p>
      {writing && block.text.startsWith(THINK) && lines}
    </div>
  );
}

/** One session on paper: the whole session with room to write, then the group notes. */
export function GuideSession({ study, session }: { study: Study; session: Session }) {
  const { meta, sections } = session;
  return (
    <article data-guide-session className="space-y-4">
      <header className="space-y-1">
        <p className="font-ui text-xs font-bold uppercase tracking-[.12em] text-accent-ink">
          Word on the Water · {study.meta.title} · Group guide
        </p>
        <p className="font-display text-[1.9rem] font-semibold uppercase leading-tight">
          Session {meta.n}: {meta.title}
        </p>
        <p className="font-ui text-sm text-muted">
          {meta.passage} · {meta.minutes} minutes (30 to 45 with the extra questions)
        </p>
      </header>
      <blockquote className="border-l-[3px] border-accent pl-4 italic">
        {meta.keyVerse.text} ({meta.keyVerse.ref}, {study.meta.translation})
      </blockquote>
      <p className="font-ui text-sm text-muted">
        <b>For the leader:</b> {words.guideCover.forTheLeader}
      </p>
      {sections.map(({ heading, markdown }) => {
        const step = STEPS.findIndex((s) => s.name === heading);
        const group = heading === "For groups";
        return (
          <section
            key={heading}
            className={`space-y-2.5 ${group ? "break-inside-avoid rounded-md border border-line bg-surface p-4" : ""}`}
          >
            <h2 className="break-after-avoid font-display text-lg font-semibold uppercase tracking-[.1em] text-accent-ink">
              {step >= 0 ? `${step + 1} · ${heading}` : heading}
            </h2>
            {studyBlocks(markdown).map((block, i) => (
              <Block key={i} block={block} writing={!group} />
            ))}
          </section>
        );
      })}
    </article>
  );
}

/** What Crossway asks for wherever the text is printed. */
export function GuideNotice() {
  return (
    <p className="font-ui text-[11px] text-muted">
      {ESV_NOTICE} {ESV_LIMITS}{" "}
      <a href={ESV_URL} className="underline">
        www.esv.org
      </a>
    </p>
  );
}
