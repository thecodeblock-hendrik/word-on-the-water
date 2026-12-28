"use client";

import { type ReactNode, useState, useSyncExternalStore } from "react";

import { study as words } from "@/content/study";
import { readAnswers, saveAnswer, subscribeAnswers } from "@/lib/studies/answers";
import { markStarted } from "@/lib/studies/welcomed";

const notYet = () => null;

/**
 * A question and the reader's answer to it, saved as they type. Without JavaScript nothing could
 * be saved, so only the question shows. The box has no name and is in no form: nothing sends it.
 */
export function AnswerBox({
  study,
  id,
  children,
}: {
  study: string;
  id: string;
  children: ReactNode;
}) {
  const stored = useSyncExternalStore(subscribeAnswers, () => readAnswers(study)[id] ?? "", notYet);
  // Words that could not be saved stay on the screen.
  const [unsaved, setUnsaved] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  if (stored === null) return <div>{children}</div>;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id}>{children}</label>
      <textarea
        id={id}
        rows={3}
        value={unsaved ?? stored}
        placeholder={words.answers.placeholder}
        onChange={(event) => {
          const text = event.target.value;
          const kept = saveAnswer(study, id, text);
          setUnsaved(kept ? null : text);
          setSaved(kept);
          if (text.trim()) markStarted();
        }}
        className="w-full rounded-[14px] border border-muted bg-surface p-3 font-ui text-base not-italic text-ink placeholder:text-muted"
      />
      <p className="flex justify-between gap-3 font-ui text-xs text-muted">
        <span>Saved on this device only</span>
        <span role="status">
          {unsaved !== null
            ? "Not saved: this browser is blocking storage. Copy your words before you leave."
            : saved && stored
              ? "Saved"
              : ""}
        </span>
      </p>
    </div>
  );
}
