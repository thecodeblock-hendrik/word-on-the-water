import type { Metadata } from "next";
import { cookies } from "next/headers";

import { DeleteAnswers } from "@/components/study/delete-answers";
import { FreshPlace } from "@/components/study/fresh-place";
import { GuideLinks } from "@/components/study/guide-links";
import { HomeScreenAdvice } from "@/components/study/home-screen-advice";
import { ProgressRing } from "@/components/study/progress-ring";
import { SetPath } from "@/components/study/set-path";
import { Welcome } from "@/components/study/welcome";
import { study as words } from "@/content/study";
import { findStudy } from "@/lib/studies/find";
import { placeHref } from "@/lib/studies/place";
import { questionGroups } from "@/lib/studies/questions";
import { placeValue, savedPlace, savedProgress } from "@/lib/studies/saved-progress";
import { parseView, STUDY_VIEW_COOKIE } from "@/lib/studies/view";
import { STARTED_COOKIE } from "@/lib/studies/welcomed";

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
  const done = await savedProgress(study);
  const place = await savedPlace(study);
  const jar = await cookies();
  const view = parseView(jar.get(STUDY_VIEW_COOKIE)?.value) ?? "steps";
  const resume = place
    ? { session: place.session, href: placeHref(meta.slug, place, view) }
    : undefined;
  const welcome = done.length === 0 && !place && !jar.has(STARTED_COOKIE);
  return (
    <div
      data-legal-footer
      className="mx-auto grid max-w-[640px] gap-6 pb-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[22px]"
    >
      <FreshPlace study={meta.slug} seen={await placeValue(study)} />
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
        <ProgressRing done={done.length} total={sessions.length} />
      </header>
      {welcome && <Welcome start={`/studies/${meta.slug}/${sessions[0].meta.id}`} />}
      <figure className="grid gap-1 border-l-4 border-accent pl-4">
        <blockquote className="font-serif text-lg italic">“{meta.anchorVerse.text}”</blockquote>
        <figcaption className="font-ui text-sm text-muted">
          {meta.anchorVerse.ref} ({meta.translation})
        </figcaption>
      </figure>
      <HomeScreenAdvice study={meta.slug} place="card" groups={questionGroups(study)} />
      <SetPath study={study} done={done} resume={resume} />
      {/* The welcome says the same, so only one of the two shows. */}
      {!welcome && (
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
      )}
      <GuideLinks study={meta.slug} name="study" />
      <DeleteAnswers study={meta.slug} />
    </div>
  );
}
