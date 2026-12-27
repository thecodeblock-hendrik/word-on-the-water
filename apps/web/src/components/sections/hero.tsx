import { TideChart } from "@/components/sections/tide-chart";
import { pillOutlineClasses, punchArrowClasses, punchClasses } from "@/components/ui/pill";
import { SeriesArt } from "@/components/videos/series-art";
import { hero } from "@/content/landing";
import { artFocusClass, type Series } from "@/lib/devotionals/series";
import { TRANSLATION, formatReference } from "@/lib/scripture";

const sides =
  "pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]";

/** A surfboard painted with the current series' art. */
function Board({ series, size, className }: { series: Series; size: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      data-board={size === "40px" ? "small" : "big"}
      className={`overflow-hidden rounded-[50%/46%_46%_54%_54%] border-on-deep ${className}`}
    >
      <SeriesArt
        slug={series.slug}
        sizes={size}
        eager={false}
        frame="absolute inset-0"
        className={`size-full object-cover ${artFocusClass(series)}`}
      />
      <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-on-deep" />
    </span>
  );
}

/**
 * "One a week. At dawn.", with one call to action and Mark 4:41. One hero for every screen: navy
 * on phones with the verse first, orange from md with the buttons first and a large board.
 */
export function Hero({ series }: { series: Series }) {
  const [first, second] = hero.ctas.primary.lines;
  return (
    <section
      aria-labelledby="hero-headline"
      className="overflow-hidden bg-deep pt-10 text-on-deep md:bg-accent md:pt-13 md:text-on-accent"
    >
      <h1 className="sr-only">Word on the Water</h1>
      <div className={`mx-auto max-w-[1180px] ${sides}`}>
        <h2
          id="hero-headline"
          className="font-display text-[clamp(3.6rem,15vw,12rem)] font-bold uppercase leading-[.86]"
        >
          <span className="block">{hero.headline[0]}</span>{" "}
          {/* Kept out of the board's column, so a wider fallback font wraps instead of running under it. */}
          <span className="block md:mr-[34%] min-[1100px]:mr-[260px]">{hero.headline[1]}</span>
        </h2>
        <div className="md:mt-8 md:grid md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] md:gap-7">
          <div className="flex flex-col items-start">
            <blockquote className="mt-5 text-balance font-serif text-[clamp(1.7rem,7.4vw,2.1rem)] italic leading-[1.2] md:mt-8 md:max-w-[19ch] md:text-[clamp(2.1rem,4vw,3.3rem)]">
              “{hero.verse.text}”
            </blockquote>
            <p className="mt-2 font-display text-lg font-bold uppercase tracking-[.14em] text-accent-on-deep md:text-on-accent">
              {`${formatReference(hero.verse.reference)} (${TRANSLATION})`}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 md:order-first md:mt-0">
              <a href={hero.ctas.primary.href} className={punchClasses()}>
                <span>
                  <span className="block">{first}</span> <span className="block">{second}</span>
                </span>
                <span aria-hidden="true" className={punchArrowClasses()}>
                  ↓
                </span>
              </a>
              <a href={hero.ctas.secondary.href} className={pillOutlineClasses()}>
                {hero.ctas.secondary.label}
              </a>
            </div>
            <p data-lede className="mt-6 max-w-[50ch]">
              {hero.lede}
            </p>
          </div>
          <Board
            series={series}
            size="230px"
            className="relative hidden aspect-[10/27] w-[190px] rotate-9 self-start justify-self-center border-[7px] shadow-[0_30px_50px_rgb(0_0_0/.35)] md:block min-[1100px]:-mr-1.5 min-[1100px]:-mt-25 min-[1100px]:w-[230px] min-[1100px]:justify-self-end min-[1100px]:border-8"
          />
        </div>
      </div>
      <TideChart>
        <Board
          series={series}
          size="40px"
          className="absolute left-[92.9%] top-[19%] z-10 -ml-[22px] -mt-[38px] h-28 w-[38px] rotate-14 border-4 shadow-[0_14px_24px_rgb(0_0_0/.45)] md:hidden"
        />
      </TideChart>
    </section>
  );
}
