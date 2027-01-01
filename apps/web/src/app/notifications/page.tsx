import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NoticeList } from "@/components/push/notice-list";
import { push } from "@/content/push";
import { pushControl } from "@/lib/push/server-control";

export const metadata: Metadata = {
  title: push.page,
  robots: { index: false, follow: false },
};

/** What this device has been sent. The list is on the device, so the server renders none of it. */
export default function Notifications() {
  const control = pushControl();
  if (!control) notFound();
  return (
    <section
      data-legal-footer
      className="mx-auto max-w-[680px] py-10 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
    >
      <h1 className="font-display text-[clamp(2.2rem,7vw,3.4rem)] font-semibold uppercase leading-[1.05] tracking-[.03em]">
        {push.page}
      </h1>
      <NoticeList {...control} />
    </section>
  );
}
