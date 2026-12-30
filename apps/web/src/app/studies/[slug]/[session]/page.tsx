import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClearStudyReturn } from "@/components/study/clear-study-return";
import { Completion } from "@/components/study/completion";
import { HomeScreenAdvice } from "@/components/study/home-screen-advice";
import { MarkDone } from "@/components/study/mark-done";
import { SavedAnswers } from "@/components/study/saved-answers";
import { DeleteAnswers } from "@/components/study/delete-answers";
import { EsvNotice } from "@/components/study/esv-notice";
import { FocusHeading } from "@/components/study/focus-heading";
import { FreshPlace } from "@/components/study/fresh-place";
import { GuideLinks } from "@/components/study/guide-links";
import { ReadItLink } from "@/components/study/read-it-link";
import { SavePlace, SaveScrolledPlace } from "@/components/study/save-place";
import { SessionLinks } from "@/components/study/session-links";
import { SessionSection } from "@/components/study/session-section";
import { StepButtons } from "@/components/study/step-buttons";
import { StepList } from "@/components/study/step-list";
import { SwellLine } from "@/components/study/swell-line";
import { ViewSwitch } from "@/components/study/view-switch";
import { study as words } from "@/content/study";
import { isBibleEnabled } from "@/lib/bible/flag";
import { today } from "@/lib/devotionals/format";
import { loadContent, published } from "@/lib/devotionals/load";
import { esvConfig } from "@/lib/esv/config";
import { findStudy } from "@/lib/studies/find";
import { studyBlocks } from "@/lib/studies/blocks";
import { questionGroups, sessionQuestions } from "@/lib/studies/questions";
import { readItHref } from "@/lib/studies/read-it";
import { placeValue, savedPlace, savedProgress } from "@/lib/studies/saved-progress";
import { placeAt, sectionId, STEPS, stepQuery } from "@/lib/studies/steps";
import { parseView, STUDY_VIEW_COOKIE } from "@/lib/studies/view";

type Props = {
  params: Promise<{ slug: string; session: string }>;
  searchParams: Promise<{ step?: string; q?: string }>;
};

async function find({ params }: Pick<Props, "params">) {
  const { slug, session: id } = await params;
  const study = findStudy(slug);
  const at = study.sessions.findIndex((s) => s.meta.id === id);
  if (at < 0) notFound();
  return {
    study,
    session: study.sessions[at],
    previous: study.sessions[at - 1],
    next: study.sessions[at + 1],
  };
}

export async function generateMetadata(props: Pick<Props, "params">): Promise<Metadata> {
  const { study, session } = await find(props);
  const { title, passage, id } = session.meta;
  return {
    title: `${title} (${passage})`,
    description: `A Bible study of ${passage}, from ${study.meta.title}`,
    alternates: { canonical: `/studies/${study.meta.slug}/${id}` },
  };
}

/**
 * One session. Every section is in the page; the step view shows the one named in the address
 * (none on the intro). "For groups" is left to the group guide.
 */
export default async function SessionPage(props: Props) {
  const { study, session, previous, next } = await find(props);
  const { meta, sections } = session;
  const home = `/studies/${study.meta.slug}`;
  const path = `${home}/${meta.id}`;
  const shown = sections.filter((s) => s.heading !== "For groups");
  const questions = studyBlocks(shown.find((s) => s.heading === "Look Closer")!.markdown).flatMap(
    (block) => (block.kind === "numbers" ? block.items : []),
  ).length;

  const shell =
    "mx-auto grid max-w-[640px] grid-cols-1 gap-4 pb-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]";
  const { step, q } = await props.searchParams;
  if (step === "done") {
    return (
      <div data-own-credit className={shell}>
        <Completion study={study} session={session} next={next} />
        <EsvNotice />
      </div>
    );
  }

  const done = (await savedProgress(study)).includes(meta.id);
  const view = parseView((await cookies()).get(STUDY_VIEW_COOKIE)?.value) ?? "steps";
  const place = view === "steps" ? placeAt(step, q, questions) : null;
  const stepId = place ? STEPS[place.step].id : "";
  const intro = view === "steps" && !place;
  const found = await savedPlace(study);
  const saved = found?.session === meta.id ? found : null;
  // Go Deeper is shown under Pray in the step view.
  const resume =
    intro && saved
      ? placeAt(
          saved.section === "go-deeper" ? "pray" : saved.section,
          String(saved.q + 1),
          questions,
        )!
      : undefined;

  /** The step view shows one section; Go Deeper comes with Pray. */
  const hidden = (id: string) =>
    view === "steps" && id !== stepId && !(id === "go-deeper" && stepId === "pray");

  const version = esvConfig() ? "esv" : "bsb";
  const related =
    meta.relatedDevotional &&
    published(loadContent().devotionals, today()).find((d) => d.slug === meta.relatedDevotional);
  const short = study.meta.sessions.find((s) => s.id === meta.id)!.passage;
  const switcher = (
    <ViewSwitch
      path={path}
      view={view}
      at={stepId}
      from={place ? `${path}${stepQuery(place)}` : path}
      bible={isBibleEnabled() ? { href: readItHref(version, meta), passage: short } : undefined}
    />
  );

  return (
    <div data-own-credit className={shell}>
      <ClearStudyReturn />
      {/* A step saves its own place; the intro and one page only show the one saved. */}
      {!place && <FreshPlace study={study.meta.slug} seen={await placeValue(study)} />}
      {place && !done && (
        <SavePlace study={study.meta.slug} session={meta.id} section={stepId} q={place.q} />
      )}
      {place ? (
        <header className="grid gap-3 pt-3">
          <h1 className="sr-only">{meta.title}</h1>
          <Link
            href={path}
            className="inline-flex min-h-11 items-center justify-self-start font-ui text-sm underline"
          >
            Close
          </Link>
          <p className="font-ui text-[13px] font-semibold text-muted">
            {STEPS[place.step].name} · {place.step + 1} of {STEPS.length}
          </p>
          <SwellLine step={place.step} />
          {stepId === "look-closer" && (
            <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
              Question {place.q + 1} of {questions}
            </p>
          )}
          <FocusHeading key={stepQuery(place)} id={`${stepId}-h`} />
        </header>
      ) : (
        <header className="grid gap-2">
          <nav aria-label="Breadcrumb" className="font-ui text-[13px] text-muted">
            <Link href={home} className="inline-flex min-h-11 items-center underline">
              {study.meta.title}
            </Link>
          </nav>
          <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
            Session {meta.n} · {meta.passage}
          </p>
          <h1
            tabIndex={-1}
            className="font-display text-[clamp(2.2rem,8vw,3.2rem)] font-semibold uppercase leading-[1.05] tracking-[.03em]"
          >
            {meta.title}
          </h1>
          <p className="font-ui text-sm text-muted">{meta.minutes} min</p>
          <figure className="grid gap-1 border-l-4 border-accent pl-4">
            <blockquote className="font-serif text-lg italic">“{meta.keyVerse.text}”</blockquote>
            <figcaption className="font-ui text-sm text-muted">
              {meta.keyVerse.ref} ({study.meta.translation})
            </figcaption>
          </figure>
        </header>
      )}
      {/* On a phone, one row that scrolls sideways; the padding leaves room for the focus outline. */}
      {view === "page" && (
        <nav
          aria-label="Sections"
          className="-m-1 flex gap-2 overflow-x-auto p-1 font-ui text-sm sm:flex-wrap"
        >
          {shown.map(({ heading }) => (
            <a
              key={heading}
              href={`#${sectionId(heading)}`}
              className="inline-flex min-h-11 flex-none items-center rounded-full border border-line bg-surface px-4"
            >
              {heading}
            </a>
          ))}
        </nav>
      )}
      {!place && done && (
        <p className="rounded-[14px] border border-accent bg-surface px-4 py-3 font-ui text-sm font-semibold">
          {words.reopened.banner}
        </p>
      )}
      {intro && (
        <>
          {done ? (
            <SavedAnswers study={study.meta.slug} questions={sessionQuestions(session)} />
          ) : (
            <HomeScreenAdvice
              study={study.meta.slug}
              place="intro"
              groups={questionGroups(study)}
            />
          )}
          <StepList resume={resume && { step: resume.step, href: `${path}${stepQuery(resume)}` }} />
        </>
      )}
      {view === "page" && !done && (
        <SaveScrolledPlace
          study={study.meta.slug}
          saved={saved ?? { session: meta.id, section: "", q: 0 }}
        />
      )}
      {shown.map(({ heading, markdown }) => (
        <SessionSection
          key={heading}
          study={study.meta.slug}
          session={meta.id}
          heading={heading}
          markdown={markdown}
          hidden={hidden(sectionId(heading))}
          here={view === "page" && saved?.section === sectionId(heading)}
          question={place && heading === "Look Closer" ? place.q : undefined}
        >
          {heading === "Read It" && isBibleEnabled() && (
            <>
              <ReadItLink
                href={readItHref(version, meta)}
                back={
                  view === "page"
                    ? `${path}#${sectionId(heading)}`
                    : `${path}?step=${sectionId(heading)}`
                }
              >
                {/* study.yml has the short form: "Mark 16", not the note about its ending. */}
                Read {short}
              </ReadItLink>
              {version === "bsb" && (
                <p className="font-ui text-sm text-muted">
                  It opens in the Berean Standard Bible; the quotes in this study are from the ESV.
                </p>
              )}
            </>
          )}
        </SessionSection>
      ))}
      {view === "page" && !done && (
        <div className="grid">
          <MarkDone
            study={study.meta.slug}
            session={meta.id}
            label="Mark as done"
            className="min-h-12 rounded-full bg-accent px-5 font-ui font-bold text-on-accent"
          />
        </div>
      )}
      {!place && (
        <>
          <GuideLinks study={study.meta.slug} name={meta.id} />
          <SessionLinks
            home={home}
            previous={previous}
            next={next}
            related={related ? { slug: related.slug, title: related.meta.title } : undefined}
          />
          <DeleteAnswers study={study.meta.slug} />
        </>
      )}
      <EsvNotice />
      {view === "page" && (
        // At hand while reading, so switching can start from the section on screen.
        <div
          data-floating-controls
          className="pointer-events-none sticky bottom-0 z-30 grid justify-center pb-[max(.75rem,env(safe-area-inset-bottom))] *:pointer-events-auto *:shadow-menu"
        >
          {switcher}
        </div>
      )}
      {view === "steps" && (
        <StepButtons
          study={study.meta.slug}
          session={meta.id}
          path={path}
          place={place}
          questions={questions}
          again={done}
          resume={resume}
          control={switcher}
        />
      )}
    </div>
  );
}
