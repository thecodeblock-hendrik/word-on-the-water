import type { removePush, savePush } from "@/lib/actions/push";

/**
 * What the control needs from the server. The actions are handed down, not imported: an import
 * made the bundler split a landing page chunk in two, which compressed about 300 bytes worse.
 */
export type PushControl = {
  publicKey: string;
  save: typeof savePush;
  remove: typeof removePush;
};
