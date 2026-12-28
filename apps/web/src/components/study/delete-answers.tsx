"use client";

import { useState, useSyncExternalStore } from "react";

import { deleteAnswers } from "@/lib/studies/answers";

const nothing = () => () => {};
const quiet =
  "inline-flex min-h-11 items-center rounded-full border border-line px-4 font-ui text-sm font-semibold hover:border-accent";

/** Deletes every answer for a study, after asking on the page (a browser dialog would block it). */
export function DeleteAnswers({ study }: { study: string }) {
  const ready = useSyncExternalStore(
    nothing,
    () => true,
    () => false,
  );
  const [state, setState] = useState<"idle" | "asking" | "deleted" | "failed">("idle");
  if (!ready) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 font-ui text-sm">
      {state === "asking" ? (
        <>
          <p className="w-full">Delete every answer on this device for this study?</p>
          <button
            type="button"
            className={quiet}
            onClick={() => setState(deleteAnswers(study) ? "deleted" : "failed")}
          >
            Yes, delete them
          </button>
          <button type="button" className={quiet} onClick={() => setState("idle")}>
            Keep them
          </button>
        </>
      ) : (
        <button type="button" className={quiet} onClick={() => setState("asking")}>
          Delete my answers
        </button>
      )}
      <p role="status" className="text-muted">
        {state === "deleted" && "Your answers are deleted."}
        {state === "failed" && "Your answers could not be deleted in this browser."}
      </p>
    </div>
  );
}
