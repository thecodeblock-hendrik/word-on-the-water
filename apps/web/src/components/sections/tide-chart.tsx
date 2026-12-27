import type { ReactNode } from "react";

import { tide } from "@/content/landing";

const SWELL = "M0 190C90 190 110 150 200 160S330 205 420 170 560 30 650 34L700 46";

/**
 * The week drawn as a swell that peaks on Saturday at dawn. A fixed drawing, not live data, read
 * out as one image. `children` is what rides the crest.
 */
export function TideChart({ children }: { children?: ReactNode }) {
  return (
    <div role="img" aria-label={tide.label} className="relative h-[300px]">
      <svg
        viewBox="0 0 700 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        data-tide-line
        className="tide-line absolute inset-0 size-full"
      >
        <path className="fill-accent opacity-20 md:fill-on-accent" d={`${SWELL}V220H0Z`} />
        <path
          className="fill-none stroke-accent stroke-[5] [vector-effect:non-scaling-stroke] md:stroke-on-accent"
          d={SWELL}
        />
      </svg>
      <span className="absolute left-[92.9%] top-[19%] -ml-[33px] -mt-[33px] size-[66px] rounded-full bg-[#ffe3bd] shadow-[0_0_0_14px_rgb(255_227_189/.28),0_0_60px_20px_rgb(255_227_189/.45)]" />
      {children}
      <p className="absolute right-[24%] top-[4%] text-right font-ui font-bold leading-tight md:right-[17%]">
        {tide.note[0]}
        <br />
        {tide.note[1]}
      </p>
      <ol className="absolute inset-x-0 bottom-0 grid list-none grid-cols-7 pb-4 text-center font-ui font-semibold">
        {tide.days.map((day) => (
          <li key={day} className="last:mx-1.5 last:rounded-full last:bg-on-deep last:text-deep">
            {day}
          </li>
        ))}
      </ol>
    </div>
  );
}
