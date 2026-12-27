import { pillClasses } from "@/components/ui/pill";
import { SeriesArt } from "@/components/videos/series-art";
import { reel } from "@/content/landing";
import type { Devotional } from "@/lib/devotionals/parse";
import { artFocusClass, type Series } from "@/lib/devotionals/series";
import { INSTAGRAM_URL } from "@/lib/site";

const external = { target: "_blank", rel: "noopener" };

/** The devotional's first pull quote (a line starting "> "), or its summary. */
function line({ meta, sections }: Devotional): string {
  for (const { markdown } of sections) {
    const quote = markdown.match(/^> (.+)$/m);
    if (quote) return quote[1];
  }
  return meta.summary;
}

/** The way to this week's reel: a plain link to Instagram, so nothing is embedded or tracked. */
export function Reel({ devotional, series }: { devotional: Devotional; series: Series }) {
  const href = devotional.meta.reel ?? INSTAGRAM_URL;
  return (
    <section
      aria-labelledby="reel-h"
      className="mt-12 grid items-center gap-8 rounded-[44px] bg-deep px-5 py-10 text-on-deep md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:gap-12 md:p-16"
    >
      {/* A second way to the same place for a tap or click; the button is the one in the tab order. */}
      <a
        href={href}
        {...external}
        data-cover
        tabIndex={-1}
        aria-hidden="true"
        className="relative isolate block aspect-[9/16] w-full max-w-[280px] justify-self-center overflow-hidden rounded-[28px]"
      >
        <SeriesArt
          slug={series.slug}
          sizes="280px"
          eager={false}
          frame="absolute inset-0 -z-10"
          className={`size-full object-cover ${artFocusClass(series)}`}
        />
        <span className="absolute left-1/2 top-[44%] grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[rgb(10_14_28/.6)]">
          <svg viewBox="0 0 24 24" className="ml-1 size-7 fill-white">
            <path d="M6 4l14 8-14 8z" />
          </svg>
        </span>
        <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgb(10_14_28/.9))] px-4 pb-5 pt-12 font-display text-[1.8rem] font-bold uppercase leading-none text-[#fbf3e8]">
          {devotional.meta.title}
        </span>
      </a>
      <div className="grid justify-items-start gap-5">
        <h2
          id="reel-h"
          className="text-balance font-display text-[clamp(2.7rem,6vw,4.5rem)] font-bold uppercase leading-[.95]"
        >
          {reel.heading}
        </h2>
        <p className="text-[1.35rem] italic leading-snug">“{line(devotional)}”</p>
        <p>{reel.note}</p>
        <a href={href} {...external} className={pillClasses()}>
          {reel.button}
        </a>
      </div>
    </section>
  );
}
