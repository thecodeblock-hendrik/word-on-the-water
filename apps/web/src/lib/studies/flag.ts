/** The Bible study pages and their links are hidden until STUDIES_ENABLED=1. */
export function isStudiesEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.STUDIES_ENABLED === "1";
}
