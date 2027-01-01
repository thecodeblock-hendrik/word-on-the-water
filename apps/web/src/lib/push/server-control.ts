import "server-only";

import { removePush, savePush } from "@/lib/actions/push";
import type { PushControl } from "@/lib/push/control";
import { pushPublicKey } from "@/lib/push/flag";

/** Nothing while notifications are switched off. */
export function pushControl(): PushControl | undefined {
  const publicKey = pushPublicKey();
  return publicKey ? { publicKey, save: savePush, remove: removePush } : undefined;
}
