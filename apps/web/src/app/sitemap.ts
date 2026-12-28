import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { today } from "@/lib/devotionals/format";
import { PRIVACY_UPDATED } from "@/content/privacy";
import { isViewable, loadContent } from "@/lib/devotionals/load";
import { seriesArchive } from "@/lib/devotionals/series-archive";
import { absoluteUrl } from "@/lib/site";
import { isStudiesEnabled } from "@/lib/studies/flag";
import { loadStudies } from "@/lib/studies/load";
import { isVideosEnabled } from "@/lib/videos/flag";
import { SERIES_PATH } from "@/lib/videos/links";

const studyPaths = () => [
  "/studies",
  ...loadStudies().flatMap(({ meta, sessions }) => [
    `/studies/${meta.slug}`,
    ...sessions.map((session) => `/studies/${meta.slug}/${session.meta.id}`),
  ]),
];

/**
 * The home page and every devotional a reader can open today, newest first. It reads the calendar
 * on each request, because a devotional appears on its publish day with no redeploy. The thank-you
 * page is left out on purpose: it is kept out of search results. The series pages are listed once a
 * series has started, and the video and Bible study pages only while they are on. The study's guide
 * pages are never listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { devotionals, series } = loadContent();
  const day = today();
  const { latest, past } = seriesArchive(series, devotionals, day);
  const openSeries = [latest, ...past].flatMap((e) => (e ? [e.series.slug] : []));
  const open = devotionals.filter((d) => isViewable(devotionals, d.slug, day));
  return [
    { url: absoluteUrl("/"), lastModified: open[0]?.meta.publishAt },
    ...open.map((d) => ({
      url: absoluteUrl(`/devotionals/${d.slug}`),
      lastModified: d.meta.publishAt,
    })),
    ...(latest
      ? [
          { url: absoluteUrl("/series") },
          ...openSeries.map((slug) => ({ url: absoluteUrl(`/series/${slug}`) })),
        ]
      : []),
    ...(isVideosEnabled()
      ? [{ url: absoluteUrl("/videos") }, { url: absoluteUrl(SERIES_PATH) }]
      : []),
    ...(isStudiesEnabled() ? studyPaths().map((path) => ({ url: absoluteUrl(path) })) : []),
    { url: absoluteUrl("/privacy"), lastModified: PRIVACY_UPDATED },
  ];
}
