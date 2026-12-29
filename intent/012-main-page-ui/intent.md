# Intent: Main page UI enhancements
Author: Hendrik Oosthuizen   Date: 2026-12-29   Status: accepted

## Problem
On a phone, in the browser or the installed app (PWA), the main page is hard to take in section by section. Checked at 375px in Dawn patrol (light) and Night swell (dark):

- There is a large gap between the end of "Faith that holds when the sets roll in" and "Saturday's surf report".
- The two sit on the same background, so they do not read as two sections.
- "Saturday's surf report" runs into the "Watch this week's reel" panel below it, which is part of the same section.
- The swell chart under the report is a row of separate, identical-looking wave shapes, one per week. It does not look like a swell.
- "Start here" looks like the rest of the page, although it is where someone new to faith should look.
- "Simple, historic faith" runs on from "Start here" and into "Meet the writer" without standing out, although it is important content.
- The footer has no way to the Bible study.

## Proposed outcome
On a phone, a visitor can tell where each section starts and ends, and their eye is drawn to the two that matter most. On tablet and desktop, only the swell chart (4) and the footer link (7) change.

1. Less space between "Faith that holds" and "Saturday's surf report".
2. The two have different backgrounds, so they read as two sections.
3. "Saturday's surf report" shows as one section of its own, clearly apart from the reel.
4. The swell chart looks more realistic and flows as one swell across the weeks. A reader can still pick a published week. The reference given is a surf forecast chart: one continuous swell that builds and fades.
5. "Start here" is one clear section with the most emphasis on the page.
6. "Simple, historic faith" is a separate, highlighted section.
7. The footer has a "Study" group with a "Bible study" link to the study, on every screen size.
8. The Bible study and videos cards stay below the reel, and may get a better look on phones.

## Affected users and systems
Visitors on phones, in a browser or the installed app. `apps/web` only: the landing page sections and the shared footer. No API or database change.

## Constraints
- Mobile first: 375px first. Light and dark themes.
- WCAG 2.2 AA: contrast, keyboard use, visible focus, touch targets of at least 44px, reduced motion respected.
- Follow the existing design system (CLAUDE.md section 5). The landing page JavaScript and performance budgets still pass; the surf report stays without JavaScript.
- The swell chart is a drawing, not live surf data, and is our own design, not a copy of the reference.
- The footer link shows only while the Bible study is switched on (`STUDIES_ENABLED`).
- Mockups (HTML, in `docs/design/012-main-page-ui/`) are approved in the spec stage, before any code.

## Out of scope
- Changes to the words on the page.
- New sections, or a different order of sections.
- Live surf or forecast data.
- The hero, header and bottom navigation bar.
- Other pages, apart from the footer link that they share.

## Open questions
None. Decided 2026-12-29: the swell chart is the row of weekly waves under the surf report; the two cards stay where they are.

## Source
Request from Hendrik Oosthuizen, 2026-12-29, with a surf forecast chart as the example for the swell.
