import "server-only";

import { cookies } from "next/headers";

import type { Study } from "./load";
import { parsePlace, placeCookie, type SavedPlace } from "./place";
import { parseProgress, progressCookie } from "./progress";

/** The sessions this reader has finished. */
export async function savedProgress({ meta, sessions }: Study): Promise<string[]> {
  const value = (await cookies()).get(progressCookie(meta.slug))?.value;
  return parseProgress(
    value,
    sessions.map((s) => s.meta.id),
  );
}

/** Where the reader is in the study. A finished session is never in progress. */
export async function savedPlace(study: Study): Promise<SavedPlace | null> {
  const value = (await cookies()).get(placeCookie(study.meta.slug))?.value;
  const place = parsePlace(
    value,
    study.sessions.map((s) => s.meta.id),
  );
  if (!place || (await savedProgress(study)).includes(place.session)) return null;
  return place;
}
