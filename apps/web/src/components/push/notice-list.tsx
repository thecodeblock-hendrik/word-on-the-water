"use client";

import { useEffect, useState } from "react";

import { NotifyControl } from "@/components/push/notify-control";
import { push } from "@/content/push";
import type { PushControl } from "@/lib/push/control";
import { readNotices, type Notice } from "@/lib/push/notices";

/** "Fri 1 Jan", in the reader's own time zone. */
const day = (at: number) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" })
    .format(at)
    .replace(",", "");

function NoticeItem({ title, body, at, read }: Notice) {
  return (
    <li
      className={`rounded-md border border-l-4 border-line bg-surface px-3 py-2.5 ${read ? "" : "border-l-accent"}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <strong className={read ? "font-medium" : "font-bold"}>
          {!read && <span className="sr-only">{push.unread}</span>} {title}
        </strong>
        <span className="text-[13px] whitespace-nowrap text-muted">{day(at)}</span>
      </div>
      <p className="text-sm text-muted">{body}</p>
    </li>
  );
}

/** The notifications this device received, then the on/off control. */
export function NoticeList(control: PushControl) {
  const [notices, setNotices] = useState<Notice[]>();
  const [on, setOn] = useState(false);

  useEffect(() => {
    // A browser that will not keep a list (a private window) has nothing to show.
    const read = () =>
      readNotices()
        .catch(() => [])
        .then(setNotices);
    read();
    // One may have arrived, or been tapped, while the reader was elsewhere.
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);

  if (!notices) return null;
  return (
    <div className="mt-6 font-ui">
      {notices.length ? (
        <ul className="grid gap-2.5">
          {notices.map((notice) => (
            <NoticeItem key={notice.id} {...notice} />
          ))}
        </ul>
      ) : (
        <p className="font-serif text-muted">
          {on ? `${push.nothing} ${push.willShow}` : push.nothing}
        </p>
      )}
      <NotifyControl
        {...control}
        source="notifications"
        onState={setOn}
        className="mt-6 border-t border-line pt-5"
      />
    </div>
  );
}
