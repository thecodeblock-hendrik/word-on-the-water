/** When the study's "Add to Home Screen" advice stays away after "Not now". */
const KEY = "study-install-later";
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** True for a week after "Not now", or when storage is blocked and the choice could not be kept. */
export function snoozed(now: number): boolean {
  try {
    return now - Number(localStorage.getItem(KEY) ?? -WEEK) < WEEK;
  } catch {
    return true;
  }
}

export function snooze(now: number): void {
  try {
    localStorage.setItem(KEY, String(now));
  } catch {
    // Storage is blocked: snoozed already answers true there.
  }
}
