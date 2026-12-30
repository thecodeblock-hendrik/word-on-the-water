import { pillClasses } from "@/components/ui/pill";
import { INSTAGRAM_URL } from "@/lib/site";

/**
 * The header's one call to action. In a header narrower than 375px at the default font it is the
 * icon alone, so the site name still fits.
 */
export function FollowCta({
  rowFrom = "lg:@min-[60rem]:ml-0",
}: {
  rowFrom?: "lg:@min-[60rem]:ml-0" | "xl:@min-[75rem]:ml-0";
}) {
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener"
      aria-label="Follow on Instagram"
      className={`${pillClasses()} ml-auto max-[419px]:px-3.5 @max-[23.4375rem]:size-11 @max-[23.4375rem]:flex-none @max-[23.4375rem]:px-0 ${rowFrom}`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-5 flex-none fill-none stroke-current stroke-2"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="1" />
      </svg>
      <span className="@max-[23.4375rem]:hidden">Follow</span>
    </a>
  );
}
