"use client";

import { useState, useSyncExternalStore } from "react";

import { readAnswers, subscribeAnswers } from "@/lib/studies/answers";
import type { QuestionGroup } from "@/lib/studies/questions";

/** The answered questions, session by session. */
function answersText(study: string, groups: QuestionGroup[]): string {
  const saved = readAnswers(study);
  return groups
    .flatMap(({ title, questions }) => {
      const answered = questions.filter((q) => saved[q.id]?.trim());
      const lines = answered.map((q) => `${q.text}\n${saved[q.id]}`);
      return answered.length > 0 ? [[title, ...lines].join("\n\n")] : [];
    })
    .join("\n\n");
}

/** Copies every answer, to keep it or carry it to the home screen app. */
export function CopyAnswers({ study, groups }: { study: string; groups: QuestionGroup[] }) {
  const text = useSyncExternalStore(
    subscribeAnswers,
    () => answersText(study, groups),
    () => "",
  );
  const [state, setState] = useState<"idle" | "copied" | "by hand">("idle");
  if (!text) return null;
  return (
    <div className="grid justify-items-start gap-2 font-ui text-sm">
      <button
        type="button"
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setState("copied"),
            () => setState("by hand"),
          )
        }
        className="inline-flex min-h-11 items-center rounded-full border border-line px-4 font-semibold hover:border-accent"
      >
        Copy my answers
      </button>
      <p role="status" className="text-muted">
        {state === "copied" && "Copied."}
        {state === "by hand" && "Copying is blocked here. Select the text below and copy it."}
      </p>
      {state === "by hand" && (
        <textarea
          readOnly
          aria-label="Your answers"
          rows={6}
          value={text}
          className="w-full rounded-[14px] border border-muted bg-surface p-3"
        />
      )}
    </div>
  );
}
