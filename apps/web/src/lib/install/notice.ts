/** When to offer "Add to Home Screen" (intent/001-bible-study/plan.md, step 8). */

const KEY = "install-notice";
const ADDED = "added";
const CLOSED = "closed";

/**
 * True after "I've added it" (kept on the device), after closing (kept for this visit, in session
 * storage), or when a choice could not be kept.
 */
export function isHidden(device: Storage, visit: Storage): boolean {
  try {
    return device.getItem(KEY) === ADDED || visit.getItem(KEY) === CLOSED;
  } catch {
    return true;
  }
}

function keep(store: Storage, value: string) {
  try {
    store.setItem(KEY, value);
  } catch {
    // Storage is blocked: isHidden already answers true there.
  }
}

export const hideForVisit = (visit: Storage) => keep(visit, CLOSED);
export const hideForGood = (device: Storage) => keep(device, ADDED);

/** An iPad asks for desktop sites, so it says Macintosh: only its touch screen gives it away. */
export const isIos = (agent: string, touchPoints: number) =>
  /iPhone|iPad|iPod/.test(agent) || (agent.includes("Macintosh") && touchPoints > 1);

export const isInAppBrowser = (agent: string) =>
  /FBAN|FBAV|Instagram|Line\/|; wv\)|; wv;/.test(agent);
