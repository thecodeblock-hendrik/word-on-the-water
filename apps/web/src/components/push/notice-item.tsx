import Link from "next/link";
import { useId } from "react";

import { push } from "@/content/push";
import { pathOf, type Notice } from "@/lib/push/notices";

/** An underlined button, large enough to tap. */
export const textButton = "inline-flex min-h-11 items-center text-sm font-semibold underline";

/** "Fri 1 Jan", in the reader's own time zone. */
const day = (at: number) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" })
    .format(at)
    .replace(",", "");

type Props = Notice & { onMark: (read: boolean) => void; onDelete: () => void };

/** One notification: tapping it opens its page, and it can be marked or deleted. */
export function NoticeItem({ title, body, url, at, read, onMark, onDelete }: Props) {
  // Each row has the same button names, so the title says which one they act on.
  const titleId = useId();
  return (
    <li
      className={`rounded-md border border-l-4 border-line bg-surface px-3 pt-2.5 ${read ? "" : "border-l-accent"}`}
    >
      <Link href={pathOf(url)} className="block" onClick={() => onMark(true)}>
        <span className="flex items-baseline justify-between gap-3">
          <strong id={titleId} className={read ? "font-medium" : "font-bold"}>
            {!read && <span className="sr-only">{push.unread}</span>} {title}
          </strong>
          <span className="text-[13px] whitespace-nowrap text-muted">{day(at)}</span>
        </span>
        <span className="block text-sm text-muted">{body}</span>
      </Link>
      <div className="flex gap-4">
        <button
          type="button"
          aria-describedby={titleId}
          className={`${textButton} text-muted`}
          onClick={() => onMark(!read)}
        >
          {read ? push.markUnread : push.markRead}
        </button>
        <button
          type="button"
          aria-describedby={titleId}
          className={`${textButton} text-accent-ink`}
          onClick={onDelete}
        >
          {push.delete}
        </button>
      </div>
    </li>
  );
}
