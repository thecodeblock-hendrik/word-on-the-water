import "server-only";

import { type BibleVersion, versionList } from "../bible/versions.ts";

export type EsvConfig = { apiKey: string; apiUrl: string };

const API_URL = "https://api.esv.org/v3/passage/html/";

type Env = Record<string, string | undefined>;

/** The ESV API settings, or null unless ESV_ENABLED=1 and a key is set. Only tests set ESV_API_URL. */
export function esvConfig(env: Env = process.env): EsvConfig | null {
  const apiKey = env.ESV_API_KEY?.trim();
  if (env.ESV_ENABLED !== "1" || !apiKey) return null;
  return { apiKey, apiUrl: env.ESV_API_URL || API_URL };
}

/** The Bibles as this server offers them: the ESV only when it is configured. */
export function bibleVersions(env: Env = process.env): readonly BibleVersion[] {
  return versionList(esvConfig(env) !== null);
}
