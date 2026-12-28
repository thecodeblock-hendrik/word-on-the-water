"use client";

import { useSyncExternalStore } from "react";

import { readAnswers, subscribeAnswers } from "@/lib/studies/answers";
import type { Question } from "@/lib/studies/questions";

/** What the reader wrote the last time through a session. */
export function SavedAnswers({ study, questions }: { study: string; questions: Question[] }) {
  const saved = useSyncExternalStore(
    subscribeAnswers,
    () => JSON.stringify(questions.map((q) => readAnswers(study)[q.id] ?? "")),
    () => "[]",
  );
  const answers = (JSON.parse(saved) as string[]).flatMap((answer, i) =>
    answer.trim() ? [{ ...questions[i], answer }] : [],
  );
  if (answers.length === 0) return null;
  return (
    <div className="grid gap-3 rounded-[14px] border border-line bg-surface p-4">
      <p className="font-ui text-[11px] font-bold uppercase tracking-[.16em] text-accent-ink">
        Your answers (private)
      </p>
      {answers.map(({ id, text, answer }) => (
        <div key={id} className="grid gap-0.5">
          <p className="font-ui text-[13px] text-muted">{text}</p>
          <p className="whitespace-pre-wrap">{answer}</p>
        </div>
      ))}
    </div>
  );
}
