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

/** The place cookie as sent, so a page can tell later whether it has changed. */
export async function placeValue({ meta }: Study): Promise<string | undefined> {
  return (await cookies()).get(placeCookie(meta.slug))?.value;
}

/** Where the reader is in the study. A finished session is never in progress. */
export async function savedPlace(study: Study): Promise<SavedPlace | null> {
  const place = parsePlace(
    await placeValue(study),
    study.sessions.map((s) => s.meta.id),
  );
  if (!place || (await savedProgress(study)).includes(place.session)) return null;
  return place;
}
