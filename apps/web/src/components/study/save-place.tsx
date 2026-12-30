"use client";

import { useEffect } from "react";

import { savePlace } from "@/lib/studies/place";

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
