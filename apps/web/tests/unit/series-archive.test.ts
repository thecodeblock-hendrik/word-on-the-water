import { describe, expect, it } from "vitest";

import { parseDevotional } from "@/lib/devotionals/parse";
import { parseSeries } from "@/lib/devotionals/series";
import { seriesArchive, seriesWeeks } from "@/lib/devotionals/series-archive";

const series = (slug: string, title: string, dates: string[]) =>
  parseSeries(
    `title: ${title}
tagline: A tagline.
artAlt: Alt.
description: About ${title}.
outline:
${dates.map((d, i) => `  - { number: ${i + 1}, title: Plan ${i + 1}, passage: "Mark ${i + 1}", date: ${d} }`).join("\n")}
`,
    slug,
  );

const devotional = (slug: string, n: number, publishAt: string) =>
  parseDevotional(
    `---
title: Written ${n}
publishAt: ${publishAt}
author: H
series: ${slug}
seriesNumber: ${n}
passages: ["Mark ${n}"]
summary: Summary ${n}.
emailSubject: Subject
tags: [hope]
conditions:
  - { text: "A verse.", ref: "Mark 1:1 (ESV)" }
reportConditions: Dark
keyVerse: { text: "A verse.", ref: "Mark 1:1 (ESV)" }
imageAlt: Alt.
---

## The Lineup

One.

## The Word

Two.

## Paddle Out

Three.

## Pray

Four. Amen.
`,
    `${slug}-0${n}`,
  );

const advent = series("advent", "Advent", ["2026-11-28", "2026-12-05"]);
const wind = series("wind-and-sea", "Wind & Sea", ["2027-01-02", "2027-01-09", "2027-01-16"]);
const later = series("later", "Later", ["2027-03-06"]);
const all = [
  devotional("advent", 1, "2026-11-28"),
  devotional("advent", 2, "2026-12-05"),
  devotional("wind-and-sea", 1, "2027-01-02"),
];

describe("seriesArchive", () => {
  it("makes the series of the latest devotional the latest, and the rest past, newest first", () => {
    const { latest, past } = seriesArchive([advent, wind, later], all, "2027-01-03");
    expect(latest?.series.slug).toBe("wind-and-sea");
    expect(past.map((e) => e.series.slug)).toEqual(["advent"]);
  });

  it("hides a series until one of its devotionals is published", () => {
    const { latest, past } = seriesArchive([advent, wind, later], all, "2026-12-20");
    expect(latest?.series.slug).toBe("advent");
    expect(past).toEqual([]);
  });

  it("counts published weeks and is ongoing while weeks are still to come", () => {
    const { latest } = seriesArchive([advent, wind], all, "2027-01-03");
    expect(latest).toMatchObject({ published: 1, total: 3, ongoing: true });
    expect(latest?.first).toBe("2027-01-02");
    expect(latest?.last).toBe("2027-01-16");
  });

  it("is not ongoing once every week is published", () => {
    const { past } = seriesArchive([advent, wind], all, "2027-01-03");
    expect(past[0]).toMatchObject({ published: 2, total: 2, ongoing: false });
  });

  it("has no latest series before anything is published", () => {
    expect(seriesArchive([advent], all, "2026-01-01")).toEqual({ latest: undefined, past: [] });
  });
});

describe("seriesWeeks", () => {
  it("marks published weeks as links, the newest as this week, and the rest as coming", () => {
    const weeks = seriesWeeks(wind, all, "2027-01-03");
    expect(weeks.map((w) => w.state)).toEqual(["this-week", "coming", "coming"]);
    expect(weeks[0]).toMatchObject({
      title: "Written 1",
      summary: "Summary 1.",
      href: "/devotionals/wind-and-sea-01",
    });
    expect(weeks[1]).toMatchObject({ title: "Plan 2", date: "2027-01-09" });
    expect(weeks[1].href).toBeUndefined();
  });

  it("has no this-week marker once the series is complete", () => {
    expect(seriesWeeks(advent, all, "2027-01-03").map((w) => w.state)).toEqual([
      "published",
      "published",
    ]);
  });
});
