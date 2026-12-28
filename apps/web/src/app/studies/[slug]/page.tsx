import type { Metadata } from "next";

import { DeleteAnswers } from "@/components/study/delete-answers";
import { ProgressRing } from "@/components/study/progress-ring";
import { SetPath } from "@/components/study/set-path";
import { study as words } from "@/content/study";
import { findStudy } from "@/lib/studies/find";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { meta } = findStudy((await params).slug);
  return {
    title: `${meta.title} A Bible study of ${meta.book}`,
    description: meta.description,
    alternates: { canonical: `/studies/${meta.slug}` },
  };
}

/** The study home: progress, the anchor verse and the sessions in their sets. */
export default async function StudyPage({ params }: Props) {
  const study = findStudy((await params).slug);
  const { meta, sessions } = study;
  return (
    <div className="mx-auto grid max-w-[640px] gap-6 pb-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[22px]">
      <header className="flex items-center justify-between gap-3">
        <div className="grid gap-1">
          <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
            {words.eyebrow}
          </p>
          <h1
            tabIndex={-1}
            className="font-display text-[clamp(2.4rem,9vw,3.6rem)] font-semibold uppercase leading-none tracking-[.03em]"
          >
            {meta.title}
          </h1>
          <p className="font-ui text-sm text-muted">{words.meta}</p>
        </div>
        <ProgressRing done={0} total={sessions.length} />
      </header>
      <figure className="grid gap-1 border-l-4 border-accent pl-4">
        <blockquote className="font-serif text-lg italic">“{meta.anchorVerse.text}”</blockquote>
        <figcaption className="font-ui text-sm text-muted">
          {meta.anchorVerse.ref} ({meta.translation})
        </figcaption>
      </figure>
      <SetPath study={study} />
      <details className="rounded-[14px] border border-line bg-surface px-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-ui font-semibold">
          About this study
        </summary>
        <div className="grid gap-3 pb-4">
          {words.welcome.intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p className="font-ui font-semibold">{words.welcome.howTitle}</p>
          <ul className="grid gap-2">
            {words.welcome.how.map((item) => (
              <li key={item.title}>
                <b>{item.title}</b> {item.text}
              </li>
            ))}
          </ul>
        </div>
      </details>
      <DeleteAnswers study={meta.slug} />
    </div>
  );
}
