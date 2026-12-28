"use client";

import { useRef } from "react";

import { setStudyView } from "@/lib/actions/study-view";
import type { StudyView } from "@/lib/studies/view";

/** How far down the page a section's top may be and still count as the one being read. */
const READING_LINE = 160;

/** The section being read on the one-page view, or "" above the first. */
function sectionOnScreen(): string {
  const passed = [...document.querySelectorAll("section[id]:not([hidden])")].filter(
    (section) => section.getBoundingClientRect().top <= READING_LINE,
  );
  return passed.at(-1)?.id ?? "";
}

const options = [
  { view: "steps", label: "Steps" },
  { view: "page", label: "One page" },
] as const;

/** Steps or One page. A form, so it works without JavaScript; with it, your place is kept. */
export function ViewSwitch({ path, view, at }: { path: string; view: StudyView; at: string }) {
  const place = useRef<HTMLInputElement>(null);
  return (
    <form
      action={setStudyView}
      aria-label="How to read"
      className="inline-flex justify-self-start rounded-full border border-line bg-surface p-1 font-ui text-sm"
    >
      <input type="hidden" name="path" value={path} />
      <input ref={place} type="hidden" name="at" defaultValue={at} />
      {options.map((option) => (
        <button
          key={option.view}
          type="submit"
          name="view"
          value={option.view}
          aria-pressed={view === option.view}
          onClick={() => {
            // On one page the reader has scrolled: take the place from the screen.
            if (view === "page" && place.current) place.current.value = sectionOnScreen();
          }}
          className="min-h-11 rounded-full px-4 aria-pressed:bg-ink aria-pressed:font-semibold aria-pressed:text-bg"
        >
          {option.label}
        </button>
      ))}
    </form>
  );
}
