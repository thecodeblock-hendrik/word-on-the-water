/**
 * Marks <html> with data-unread while anything is unread, which is what shows the menu's dot. It is on
 * every page, so it reads the list itself rather than carry lib/push/notices.ts: keep the names in step.
 */
export function watchUnread(): () => void {
  const show = () =>
    caches
      .match("/notices.json")
      .then((saved) => saved?.json())
      .then((list?: { read: boolean }[]) =>
        document.documentElement.toggleAttribute("data-unread", !!list?.some((n) => !n.read)),
      )
      // A browser that will not keep a list has nothing unread.
      .catch(() => {});
  show();
  addEventListener("notices-changed", show);
  document.addEventListener("visibilitychange", show);
  return () => {
    removeEventListener("notices-changed", show);
    document.removeEventListener("visibilitychange", show);
  };
}
