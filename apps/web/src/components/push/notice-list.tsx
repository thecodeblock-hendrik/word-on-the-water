"use client";

import { useEffect, useState } from "react";

import { DeleteAll } from "@/components/push/delete-all";
import { NoticeItem, textButton } from "@/components/push/notice-item";
import { NotifyControl, type PushState } from "@/components/push/notify-control";
import { push } from "@/content/push";
import type { PushControl } from "@/lib/push/control";
import {
  deleteAll,
  deleteNotice,
  markAllRead,
  markNotice,
  readNotices,
  type Notice,
} from "@/lib/push/notices";

/** The notifications this device received, then the on/off control. */
export function NoticeList(control: PushControl) {
  const [notices, setNotices] = useState<Notice[]>();
  const [state, setState] = useState<PushState>();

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
        <>
          <div className="mb-2 flex justify-between gap-3">
            <button
              type="button"
              className={`${textButton} text-muted`}
              onClick={() => markAllRead().then(setNotices)}
            >
              {push.markAll}
            </button>
            <DeleteAll onConfirm={() => deleteAll().then(setNotices)} />
          </div>
          <ul className="grid gap-2.5">
            {notices.map((notice) => (
              <NoticeItem
                key={notice.id}
                {...notice}
                onMark={(read) => markNotice(notice.id, read).then(setNotices)}
                onDelete={() => deleteNotice(notice.id).then(setNotices)}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="font-serif text-muted">
          {state === "on" ? `${push.nothing} ${push.willShow}` : push.nothing}
        </p>
      )}
      <NotifyControl
        {...control}
        source="notifications"
        quietWhenOn
        onState={setState}
        className="mt-6 border-t border-line pt-5"
      />
    </div>
  );
}
