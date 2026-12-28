import Link from "next/link";

import type { Session } from "@/lib/studies/load";

const card = "grid min-h-11 content-center rounded-[14px] border border-line px-4 py-2.5";

/** The related devotional, if one is published, and the sessions on either side. */
export function SessionLinks({
  home,
  previous,
  next,
  related,
}: {
  home: string;
  previous?: Session;
  next?: Session;
  related?: { slug: string; title: string };
}) {
  return (
    <>
      {related && (
        <Link href={`/devotionals/${related.slug}`} className={card}>
          <span className="font-ui text-xs text-muted">Related devotional</span>
          <span className="font-ui font-semibold">{related.title}</span>
        </Link>
      )}
      <nav aria-label="Sessions" className="grid gap-3 sm:grid-cols-2">
        {previous && (
          <Link href={`${home}/${previous.meta.id}`} className={card}>
            <span className="font-ui text-xs text-muted">Previous session</span>
            <span className="font-ui font-semibold">{previous.meta.title}</span>
          </Link>
        )}
        {next && (
          <Link href={`${home}/${next.meta.id}`} className={`${card} sm:col-start-2`}>
            <span className="font-ui text-xs text-muted">Next session</span>
            <span className="font-ui font-semibold">{next.meta.title}</span>
          </Link>
        )}
      </nav>
    </>
  );
}
