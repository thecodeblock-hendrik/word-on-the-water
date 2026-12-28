import "server-only";

import { cookies } from "next/headers";

import type { Study } from "./load";
import { parseProgress, progressCookie } from "./progress";

/** The sessions this reader has finished. */
export async function savedProgress({ meta, sessions }: Study): Promise<string[]> {
  const value = (await cookies()).get(progressCookie(meta.slug))?.value;
  return parseProgress(
    value,
    sessions.map((s) => s.meta.id),
  );
}
