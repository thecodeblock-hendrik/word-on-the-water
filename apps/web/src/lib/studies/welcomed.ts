/** Set for a year once any session has been opened: the welcome is then done with. */
export const STARTED_COOKIE = "study-started";

/** "Look around first": keeps the welcome away until the browser is closed. */
export const LATER_COOKIE = "study-later";

/** Set in the browser from a session page, so no request is made. */
export const startedCookie = (secure: boolean) =>
  `${STARTED_COOKIE}=1; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure ? "; Secure" : ""}`;
