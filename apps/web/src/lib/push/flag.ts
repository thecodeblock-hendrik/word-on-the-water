/** The key browsers subscribe with, or nothing while notifications are switched off. */
export function pushPublicKey(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  return env.WEB_PUSH_ENABLED === "1" ? env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || undefined : undefined;
}
