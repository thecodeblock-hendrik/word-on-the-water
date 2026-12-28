"use client";

import { useState, useSyncExternalStore } from "react";

import { Steps } from "@/components/install/steps";
import { install } from "@/content/install";
import { study as words } from "@/content/study";
import { isHidden, isInAppBrowser, isIos } from "@/lib/install/notice";
import { snooze, snoozed } from "@/lib/studies/advice";
import { readAnswers, subscribeAnswers } from "@/lib/studies/answers";
import type { QuestionGroup } from "@/lib/studies/questions";

import { CopyAnswers } from "./copy-answers";

/** An iPhone or iPad browser that can add the site and has not. */
function offered(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  return (
    isIos(userAgent, maxTouchPoints) &&
    !isInAppBrowser(userAgent) &&
    !matchMedia("(display-mode: standalone)").matches &&
    !isHidden(localStorage, sessionStorage) &&
    !snoozed(Date.now())
  );
}

const button = "min-h-11 rounded-full px-4 font-ui text-[15px] font-semibold";

/**
 * Why to add the site to the home screen. The home screen app cannot see answers written in
 * Safari, so it says to add it before starting, or to copy them first once there are some. The
 * intro only has the first message.
 */
export function HomeScreenAdvice({
  study,
  place,
  groups,
  copy = true,
}: {
  study: string;
  place: "intro" | "card";
  groups: QuestionGroup[];
  /** False where the page has its own "Copy my answers". */
  copy?: boolean;
}) {
  const show = useSyncExternalStore(subscribeAnswers, offered, () => false);
  const answered = useSyncExternalStore(
    subscribeAnswers,
    () => Object.values(readAnswers(study)).some((answer) => answer.trim()),
    () => false,
  );
  const [steps, setSteps] = useState(false);
  const [later, setLater] = useState(false);
  if (!show || later || (place === "intro" && answered)) return null;
  const { advice } = words;
  return (
    <aside
      aria-label={advice.title}
      className="grid gap-2 rounded-[14px] border border-accent bg-surface p-4"
    >
      <p className="font-ui font-semibold">{advice.title}</p>
      <p className="font-ui text-sm">{answered ? advice.answered : advice.fresh}</p>
      {answered && copy && <CopyAnswers study={study} groups={groups} />}
      {steps && (
        <div className="font-ui text-[15px]">
          <Steps steps={install.iosSteps} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!steps && (
          <button
            type="button"
            onClick={() => setSteps(true)}
            className={`${button} bg-ink text-bg`}
          >
            {install.how}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            snooze(Date.now());
            setLater(true);
          }}
          className={`${button} text-muted underline`}
        >
          {advice.later}
        </button>
      </div>
    </aside>
  );
}
