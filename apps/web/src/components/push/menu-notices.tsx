"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { push } from "@/content/push";
import { readNotices } from "@/lib/push/notices";

/** The menu's way to the list, with how many are unread. */
export default function MenuNotices({ onNavigate }: { onNavigate: () => void }) {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    readNotices()
      .then((notices) => setUnread(notices.filter((notice) => !notice.read).length))
      .catch(() => {});
  }, []);
  return (
    <Link
      href="/notifications"
      prefetch={false}
      onClick={onNavigate}
      className="flex items-center justify-between border-b border-line py-3.5 font-ui text-[17px] font-medium text-ink"
    >
      {push.page}{" "}
      {unread > 0 && (
        <span className="min-w-6 rounded-full bg-accent-ink px-1.5 text-center text-sm font-semibold text-bg">
          {unread} <span className="sr-only">{push.unread.toLowerCase()}</span>
        </span>
      )}
    </Link>
  );
}
