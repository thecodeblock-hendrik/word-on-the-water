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
/** Announced when the page edits the list. */
export const CHANGED = "notices-changed";

/** The notifications this device received, newest first. */
export async function readNotices(): Promise<Notice[]> {
  const saved = await (await caches.open(CACHE)).match(KEY);
  return saved ? saved.json() : [];
}

/** Saves an edited list and answers with it. Holds the worker's lock, so neither loses a change. */
async function change(edit: (notices: Notice[]) => Notice[]): Promise<Notice[]> {
  return navigator.locks.request(CACHE, async () => {
    const notices = edit(await readNotices());
    await (await caches.open(CACHE)).put(KEY, new Response(JSON.stringify(notices)));
    dispatchEvent(new Event(CHANGED));
    return notices;
  });
}

export const markNotice = (id: string, read: boolean) =>
  change((notices) => notices.map((n) => (n.id === id ? { ...n, read } : n)));

export const markAllRead = () => change((notices) => notices.map((n) => ({ ...n, read: true })));

export const deleteNotice = (id: string) => change((notices) => notices.filter((n) => n.id !== id));

export const deleteAll = () => change(() => []);

/** A path on this site; anything else is the home page, as for the system notification. */
export function pathOf(url?: string): string {
  const target = new URL(url ?? "/", location.origin);
  return target.origin === location.origin ? target.pathname + target.search + target.hash : "/";
}
