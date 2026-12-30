"use client";

import { useEffect } from "react";

import { type SavedPlace, savePlace } from "@/lib/studies/place";
import { sectionOnScreen } from "@/lib/studies/reading";

/** Remembers on this device the step the reader is on. */
export function SavePlace({
  study,
  session,
  section,
  q,
}: {
  study: string;
  session: string;
  section: string;
  q: number;
}) {
  useEffect(() => savePlace(study, { session, section, q }), [study, session, section, q]);
  return null;
}

/** On one page: remembers the section scrolled to. Opening the page alone saves nothing. */
export function SaveScrolledPlace({ study, saved }: { study: string; saved: SavedPlace }) {
  const { session, section, q } = saved;
  useEffect(() => {
    let last = "";
    const onScroll = () => {
      const now = sectionOnScreen();
      if (!now || now === last) return;
      last = now;
      // The question reached in the step view still stands in its own section.
      savePlace(study, { session, section: now, q: now === section ? q : 0 });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [study, session, section, q]);
  return null;
}
