import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { FreshPlace } from "@/components/study/fresh-place";
import { card, cardBand, cardBody } from "@/components/study/study-card";
import { isStudiesEnabled } from "@/lib/studies/flag";
import { loadStudies, type Study } from "@/lib/studies/load";
import { placeValue, savedPlace, savedProgress } from "@/lib/studies/saved-progress";

export function generateMetadata(): Metadata {
  if (!isStudiesEnabled()) notFound();
  return {
    title: "Bible study",
    description: "Short Bible studies to do at your own pace.",
    alternates: { canonical: "/studies" },
  };
}

/** Started and not finished: a saved place, or some of the sessions done. */
async function inProgress(study: Study): Promise<boolean> {
  if (await savedPlace(study)) return true;
  const done = (await savedProgress(study)).length;
  return done > 0 && done < study.sessions.length;
}

export default async function StudiesPage() {
  if (!isStudiesEnabled()) notFound();
  const studies = await Promise.all(
    loadStudies().map(async (study) => ({
      ...study,
      started: await inProgress(study),
      seen: await placeValue(study),
    })),
  );
  return (
    <div
      data-legal-footer
      className="mx-auto grid max-w-[640px] gap-4 pb-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[22px]"
    >
      <h1
        tabIndex={-1}
        className="font-display text-[clamp(2.2rem,7vw,3.4rem)] font-semibold uppercase leading-[1.05] tracking-[.03em]"
      >
        Bible study
      </h1>
      <p className="text-muted">Short studies to do at your own pace.</p>
      {studies.map(({ meta, seen }) => (
        <FreshPlace key={meta.slug} study={meta.slug} seen={seen} />
      ))}
      {studies.map(({ meta, sessions, started }) => (
        <Link key={meta.slug} href={`/studies/${meta.slug}`} className={card}>
          <div className={cardBand}>
            <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
              {meta.book} · {sessions.length} sessions
            </p>
            <h2 className="font-display text-[2rem] font-semibold uppercase leading-[1.1] tracking-[.04em]">
              {meta.title}
            </h2>
            {started && (
              <p className="mt-2 inline-block rounded-full bg-accent px-2.5 py-0.5 font-ui text-[11px] font-bold uppercase tracking-[.16em] text-on-accent">
                In progress
              </p>
            )}
          </div>
          <div className={cardBody}>
            <p className="font-ui text-sm text-muted">{meta.tagline}</p>
            <span className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-5 font-ui font-bold text-on-accent">
              {started ? "Continue study" : "Open the study"}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
