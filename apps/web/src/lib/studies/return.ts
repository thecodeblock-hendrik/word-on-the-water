const RETURN = "wotw-study-return";
const CHANGED = "wotw:study-return";

/**
 * The way back to a session, for a reader who left it with Read It. Like the way back to the chat,
 * it lives in this tab's sessionStorage, never in an address. Storage can be blocked, so every
 * call is guarded.
 */
function write(value: string | null): void {
  try {
    if (value === null) sessionStorage.removeItem(RETURN);
    else sessionStorage.setItem(RETURN, value);
  } catch {
    // Without storage there is simply no way back to offer.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export const markStudyLeft = (url: string) => write(url);

export const clearStudyReturn = () => write(null);

/** The page to go back to, or null. Anything that is not a path on this site is ignored. */
export function studyReturnUrl(): string | null {
  try {
    const url = sessionStorage.getItem(RETURN);
    return url && url.startsWith("/") && !url.startsWith("//") ? url : null;
  } catch {
    return null;
  }
}

export function subscribeStudyReturn(onChange: () => void): () => void {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}
