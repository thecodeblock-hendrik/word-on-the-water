export const WELCOMED_COOKIE = "study-welcomed";

/** Set in the browser when the reader starts from the welcome, so no request is made. */
export const welcomedCookie = (secure: boolean) =>
  `${WELCOMED_COOKIE}=1; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure ? "; Secure" : ""}`;
