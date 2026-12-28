/**
 * Set for a year once the reader has started the study (Paddle out, or an answer written). A
 * finished session counts too, through the progress cookie. The welcome then stays away.
 */
export const STARTED_COOKIE = "study-started";

/** Called in the browser, so no request is made. */
export function markStarted(): void {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${STARTED_COOKIE}=1; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
}
