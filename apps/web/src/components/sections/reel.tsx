import { mediaUrl } from "@/components/devotional/media";
import { pillClasses } from "@/components/ui/pill";
import { SeriesArt } from "@/components/videos/series-art";
import { reel } from "@/content/landing";
import type { Devotional } from "@/lib/devotionals/parse";
import { pullQuote } from "@/lib/devotionals/pull-quote";
import { artFocusClass, type Series } from "@/lib/devotionals/series";
import { INSTAGRAM_URL } from "@/lib/site";

const external = { target: "_blank", rel: "noopener" };

const frame =
  "relative isolate block aspect-[9/16] w-full max-w-[280px] justify-self-center overflow-hidden rounded-[28px]";

function Art({ series }: { series: Series }) {
  return (
    <SeriesArt
      slug={series.slug}
      sizes="280px"
      eager={false}
      frame="absolute inset-0 -z-10"
      className={`size-full object-cover ${artFocusClass(series)}`}
    />
  );
}

/**
 * The reel played here. Only its picture loads before Play, and it also sits behind the player:
 * Safari drops the poster on Play before the first frame arrives. Without one, the series art does.
 */
function Player({ devotional, series }: { devotional: Devotional; series: Series }) {
  const { meta, slug } = devotional;
  const poster = meta.reelPoster && mediaUrl("devotionals", slug, meta.reelPoster);
  return (
    <div className={frame}>
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element -- the poster's own URL, loaded once
        <img src={poster} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
      ) : (
        <Art series={series} />
      )}
      <video
        src={meta.reelVideo}
        poster={poster}
        controls
        playsInline
        preload="none"
        aria-label={`Reel: ${meta.title}`}
        aria-describedby={meta.reelWords ? "reel-words" : undefined}
        className="size-full object-cover"
      />
      {meta.reelWords && (
        <p id="reel-words" className="sr-only">
          {meta.reelWords}
        </p>
      )}
    </div>
  );
}

/** Until the week's video is added: the series art as a cover that leads to Instagram. */
function Cover({ title, series, href }: { title: string; series: Series; href: string }) {
  return (
    // A second way to the same place for a tap or click; the button is the one in the tab order.
    <a href={href} {...external} data-cover tabIndex={-1} aria-hidden="true" className={frame}>
      <Art series={series} />
      <span className="absolute left-1/2 top-[44%] grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[rgb(10_14_28/.6)]">
        <svg viewBox="0 0 24 24" className="ml-1 size-7 fill-white">
          <path d="M6 4l14 8-14 8z" />
        </svg>
      </span>
      <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgb(10_14_28/.9))] px-4 pb-5 pt-12 font-display text-[1.8rem] font-bold uppercase leading-none text-[#fbf3e8]">
        {title}
      </span>
    </a>
  );
}

/**
 * This week's reel: played on the site once its video is added, with a plain link to Instagram, so
 * nothing from Instagram is embedded or tracked.
 */
export function Reel({ devotional, series }: { devotional: Devotional; series: Series }) {
  const { meta } = devotional;
  const href = meta.reel ?? INSTAGRAM_URL;
  // A video that is not on Instagram yet has nothing there to link to.
  const onInstagram = !meta.reelVideo || Boolean(meta.reel);
  return (
    <section
      aria-labelledby="reel-h"
      className="mt-12 grid items-center gap-8 rounded-[44px] bg-deep px-5 py-10 text-on-deep md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] max-md:mt-0 max-md:rounded-none md:gap-12 md:p-16"
    >
      {meta.reelVideo ? (
        <Player devotional={devotional} series={series} />
      ) : (
        <Cover title={meta.title} series={series} href={href} />
      )}
      <div className="grid justify-items-start gap-5">
        <h2
          id="reel-h"
          className="text-balance font-display text-[clamp(2.7rem,6vw,4.5rem)] font-bold uppercase leading-[.95]"
        >
          {reel.heading}
        </h2>
        <p className="text-[1.35rem] italic leading-snug">“{pullQuote(devotional)}”</p>
        <p>{onInstagram ? reel.note : reel.noteHere}</p>
        {onInstagram && (
          <a href={href} {...external} className={pillClasses()}>
            {reel.button}
          </a>
        )}
      </div>
    </section>
  );
}
