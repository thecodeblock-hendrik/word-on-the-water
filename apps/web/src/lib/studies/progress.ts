/** Which sessions are done: a first-party cookie per study, so the server can draw the ticks. */
export const progressCookie = (study: string) => `study-progress-${study}`;

/** The sessions done, in the study's order. Anything else in the cookie is ignored. */
export function parseProgress(value: string | undefined, ids: readonly string[]): string[] {
  const saved = new Set(value?.split("."));
  return ids.filter((id) => saved.has(id));
}

export const upNext = (ids: readonly string[], done: readonly string[]) =>
  ids.find((id) => !done.includes(id));
