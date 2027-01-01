/**
 * Marks <html> with data-unread while anything is unread, which is what shows the menu's dot, and puts
 * the number on the app icon. It is on
 * every page, so it reads the list itself rather than carry lib/push/notices.ts: keep the names in step.
 */
export function watchUnread(): () => void {
  const show = () =>
    caches
      .match("/notices.json")
      .then((saved) => saved?.json())
      .then((list?: { read: boolean }[]) => {
        const unread = list?.filter((n) => !n.read).length ?? 0;
        document.documentElement.toggleAttribute("data-unread", unread > 0);
        // Zero clears the icon; not every device has one to set.
        return navigator.setAppBadge?.(unread);
      })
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
