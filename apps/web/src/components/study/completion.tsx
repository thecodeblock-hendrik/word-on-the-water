import Link from "next/link";

import { study as words } from "@/content/study";
import type { Session, Study } from "@/lib/studies/load";
import { questionGroups } from "@/lib/studies/questions";

import { CopyAnswers } from "./copy-answers";
import { GuideLinks } from "./guide-links";
import { HomeScreenAdvice } from "./home-screen-advice";

const card = "grid gap-1 rounded-[14px] border border-line bg-surface p-4";
const eyebrow = "font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink";

/** After the last step: this week's step, the memory verse and where to go next. */
export function Completion({
  study,
  session: { meta },
  next,
}: {
  study: Study;
  session: Session;
  next?: Session;
}) {
  const { completion, lastCompletion } = words;
  const home = `/studies/${study.meta.slug}`;
  const groups = questionGroups(study);
  return (
    <div className="grid gap-4 pt-6">
      <h1
        tabIndex={-1}
        className="font-display text-[clamp(2.2rem,8vw,3.2rem)] font-semibold uppercase leading-[1.05] tracking-[.03em]"
      >
        {next ? completion.title : lastCompletion.title}
      </h1>
      <p className="text-muted">{completion.done(meta.n)}</p>
      {!next && (
        <div className="grid gap-3">
          <p>{lastCompletion.lines[0]}</p>
          <figure className="grid gap-1 border-l-4 border-accent pl-4">
            <blockquote className="font-serif text-lg italic">
              “{lastCompletion.quote.text}”
            </blockquote>
            <figcaption className="font-ui text-sm text-muted">
              {lastCompletion.quote.ref} ({study.meta.translation})
            </figcaption>
          </figure>
          <p>{lastCompletion.lines[1]}</p>
        </div>
      )}
      <div className={card}>
        <p className={eyebrow}>{completion.thisWeek}</p>
        <p className="font-ui font-semibold">{meta.step}</p>
      </div>
      <div className={card}>
        <p className={eyebrow}>{completion.memoryVerse}</p>
        <p className="font-serif italic">{meta.keyVerse.text}</p>
        <p className="font-ui text-sm text-muted">{meta.keyVerse.ref}</p>
      </div>
      {next && (
        <Link href={`${home}/${next.meta.id}`} className={card}>
          <span className={eyebrow}>{completion.upNext}</span>
          <span className="font-ui font-semibold">{next.meta.title}</span>
          <span className="font-ui text-sm text-muted">{next.meta.passage}</span>
        </Link>
      )}
      <CopyAnswers study={study.meta.slug} groups={groups} />
      <GuideLinks study={study.meta.slug} name={meta.id} />
      <HomeScreenAdvice study={study.meta.slug} place="card" groups={groups} copy={false} />
      <Link
        href={home}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-5 font-ui font-bold text-on-accent"
      >
        {completion.back}
      </Link>
    </div>
  );
}
