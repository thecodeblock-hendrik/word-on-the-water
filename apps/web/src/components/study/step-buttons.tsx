import Link from "next/link";
import type { ReactNode } from "react";

import { study as words } from "@/content/study";
import { MarkDone } from "@/components/study/mark-done";
import { PaddleOut } from "@/components/study/paddle-out";
import { nextPlace, type Place, previousPlace, STEPS, stepQuery } from "@/lib/studies/steps";

const main =
  "inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-accent px-5 text-center font-ui font-bold text-on-accent hover:brightness-110";

/** Back and Next, pinned to the foot of the screen under the view control. Links, so the phone's Back button works. */
export function StepButtons({
  study,
  session,
  path,
  place,
  questions,
  again,
  resume,
  control,
}: {
  control?: ReactNode;
  study: string;
  session: string;
  path: string;
  /** The session is done already, so the intro offers to go through it again. */
  again: boolean;
  /** Null on the intro, which has one button. */
  place: Place | null;
  /** On the intro of the session in progress: where the reader stopped. */
  resume?: Place;
  questions: number;
}) {
  const previous = place && previousPlace(place, questions);
  const next = place ? nextPlace(place, questions) : (resume ?? { step: 0, q: 0 });
  const sameStep = next?.step === place?.step;
  // With no place this is the intro: Continue, Paddle out, or going through a done session again.
  const label = !place
    ? resume
      ? `Continue: ${STEPS[resume.step].name}`
      : words.reopened.again
    : sameStep
      ? "Next question"
      : next
        ? `Next: ${STEPS[next.step].name}`
        : "Amen · finish";
  return (
    <div
      data-floating-controls
      className="sticky bottom-0 z-30 grid gap-1 border-t border-line bg-bg pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3"
    >
      {control}
      {place && STEPS[place.step].id === "look-closer" && next && (
        <p className="text-center font-ui text-sm text-muted">
          Answering is optional.{" "}
          <Link
            href={`${path}${stepQuery(next)}`}
            className="inline-flex min-h-11 items-center underline"
          >
            {words.answers.skip}
          </Link>
        </p>
      )}
      <div className="flex gap-2">
        {previous && (
          <Link
            href={`${path}${stepQuery(previous)}`}
            aria-label="Back"
            className="grid size-12 flex-none place-items-center rounded-full border border-line font-ui text-xl"
          >
            <span aria-hidden="true">←</span>
          </Link>
        )}
        {resume && (
          <Link
            href={`${path}${stepQuery({ step: 0, q: 0 })}`}
            className="inline-flex min-h-12 flex-none items-center rounded-full border border-line px-4 font-ui font-semibold"
          >
            Start again
          </Link>
        )}
        {next && !place && !again && !resume ? (
          <PaddleOut href={`${path}${stepQuery(next)}`} className={main} />
        ) : next ? (
          <Link href={`${path}${stepQuery(next)}`} className={main}>
            {label}
          </Link>
        ) : (
          <MarkDone study={study} session={session} label={label} className={main} />
        )}
      </div>
    </div>
  );
}
