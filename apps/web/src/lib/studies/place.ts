import { STEPS, stepQuery } from "./steps";
import type { StudyView } from "./view";

/** Where a reader is in a study: a session, a section and the Look Closer question (from 0). */
export type SavedPlace = { session: string; section: string; q: number };

/** A first-party cookie per study, so the server can draw "In progress" and its link. */
export const placeCookie = (study: string) => `study-place-${study}`;

/** Go Deeper is not a step: the step view shows it under Pray. */
const SECTIONS = [...STEPS.map((step) => step.id), "go-deeper"];

/** The cookie's value, `session.section.question`, or null if it does not match the study. */
export function parsePlace(
  value: string | undefined,
  sessions: readonly string[],
): SavedPlace | null {
  const [session, section, q, ...rest] = value?.split(".") ?? [];
  if (rest.length > 0 || !sessions.includes(session) || !SECTIONS.includes(section)) return null;
  return /^[1-9]\d*$/.test(q) ? { session, section, q: Number(q) - 1 } : null;
}

/** The address that opens a saved place in the reader's view. */
export function placeHref(study: string, { session, section, q }: SavedPlace, view: StudyView) {
  const path = `/studies/${study}/${session}`;
  if (view === "page") return `${path}#${section}`;
  const step = STEPS.findIndex((s) => s.id === (section === "go-deeper" ? "pray" : section));
  return `${path}${stepQuery({ step, q })}`;
}

/** Called in the browser, so no request is made. */
export function savePlace(study: string, { session, section, q }: SavedPlace): void {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${placeCookie(study)}=${session}.${section}.${q + 1}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
}

/** The saved value as the browser holds it now. */
export function readPlace(study: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${placeCookie(study)}=`))
    ?.split("=")[1];
}
