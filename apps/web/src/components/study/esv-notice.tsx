import { ESV_LIMITS, ESV_NOTICE, ESV_URL } from "@/lib/scripture";

/** What Crossway asks for with the text. Session pages have no footer, so it goes here. */
export function EsvNotice() {
  return (
    <footer className="grid gap-2 border-t border-line pt-4 font-ui text-xs text-muted">
      <p>
        {ESV_NOTICE} {ESV_LIMITS}
      </p>
      <a href={ESV_URL} className="inline-flex min-h-11 items-center justify-self-start underline">
        www.esv.org
      </a>
    </footer>
  );
}
