import type { Metadata } from "next";

import { GuideNotice, GuideSession } from "@/components/study/guide";
import { study as words } from "@/content/study";
import { findStudy } from "@/lib/studies/find";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { meta } = findStudy((await params).slug);
  return { title: `Group guide: ${meta.title}`, robots: { index: false } };
}

/** The page the whole study's group guide is printed from: a cover, then every session. */
export default async function StudyGuidePage({ params }: Props) {
  const study = findStudy((await params).slug);
  const { meta, sessions } = study;
  return (
    <div data-guide data-own-credit className="mx-auto max-w-[700px] space-y-6 px-4 py-6">
      <div className="grid gap-4">
        <p className="font-ui text-xs font-bold uppercase tracking-[.12em] text-accent-ink">
          Word on the Water
        </p>
        <h1 className="font-display text-[2.6rem] font-semibold uppercase leading-none">
          {words.guideCover.title}
        </h1>
        <p className="text-lg">{meta.subtitle}</p>
        <blockquote className="border-l-[3px] border-accent pl-4 italic">
          {meta.anchorVerse.text} ({meta.anchorVerse.ref}, {meta.translation})
        </blockquote>
        <p>
          <b>For the leader:</b> {words.guideCover.forTheLeader}
        </p>
        <ol className="grid gap-0.5 font-ui text-sm">
          {sessions.map(({ meta: s }) => (
            <li key={s.id}>
              Session {s.n}: {s.title} · {s.passage}
            </li>
          ))}
        </ol>
        <GuideNotice />
      </div>
      {sessions.map((session) => (
        <div key={session.meta.id} className="break-before-page">
          <GuideSession study={study} session={session} />
        </div>
      ))}
    </div>
  );
}
