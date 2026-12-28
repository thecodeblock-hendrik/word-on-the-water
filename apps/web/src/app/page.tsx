import type { Metadata } from "next";

import { About } from "@/components/sections/about";
import { BeliefsFounder } from "@/components/sections/beliefs-founder";
import { Coming } from "@/components/sections/coming";
import { SubscribeBand } from "@/components/devotional/subscribe-band";
import { Hero } from "@/components/sections/hero";
import { JsonLd } from "@/components/json-ld";
import { signup } from "@/content/landing";
import { Start } from "@/components/sections/start";
import { isChatEnabled } from "@/lib/chat/flag";
import { today } from "@/lib/devotionals/format";
import { featured, loadContent } from "@/lib/devotionals/load";
import { nextSeries, seasonWeeks } from "@/lib/devotionals/season";
import { siteJsonLd } from "@/lib/seo";
import { isStudiesEnabled } from "@/lib/studies/flag";
import { isVideosEnabled } from "@/lib/videos/flag";

// The home page is its own canonical address; everything else it inherits from the layout.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const { devotionals, series } = loadContent();
  const devotional = featured(devotionals, today())!;
  const devotionalSeries = series.find((s) => s.slug === devotional.meta.series)!;
  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <Hero series={devotionalSeries} />
      <About />
      <Coming
        devotional={devotional}
        series={devotionalSeries}
        weeks={seasonWeeks(devotionalSeries, devotionals, today(), devotional)}
        next={nextSeries(series, today())}
        videos={isVideosEnabled()}
        studies={isStudiesEnabled()}
      />
      <Start chatEnabled={isChatEnabled()} />
      <BeliefsFounder />
      <SubscribeBand source="landing_closing" heading={signup.emailHeading} />
    </>
  );
}
