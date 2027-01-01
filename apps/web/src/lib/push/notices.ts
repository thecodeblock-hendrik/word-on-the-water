export type Notice = {
  id: string;
  title: string;
  body: string;
  url?: string;
  at: number;
  read: boolean;
};

// Written by public/sw.js, which must use the same names. Nothing here is sent to us.
const CACHE = "notices-v1";
const KEY = "/notices.json";

/** The notifications this device received, newest first. */
export async function readNotices(): Promise<Notice[]> {
  const saved = await (await caches.open(CACHE)).match(KEY);
  return saved ? saved.json() : [];
}
