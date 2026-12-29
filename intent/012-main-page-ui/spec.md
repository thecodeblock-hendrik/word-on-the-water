# Spec: Main page UI enhancements
Source: intent.md   Status: approved   Skills applied: [none]

Mockups, in `docs/design/012-main-page-ui/`:
- [sections.html](../../docs/design/012-main-page-ui/sections.html): spacing, backgrounds, cards and footer, with "Now" to compare
- [swell-chart.html](../../docs/design/012-main-page-ui/swell-chart.html): three chart options
- [start-and-beliefs.html](../../docs/design/012-main-page-ui/start-and-beliefs.html): two options each

"Phone" means narrower than 768px, in a browser or the installed app.

## Requirements
Spacing and backgrounds (phone)
- R1: From the end of "Faith that holds" to the "Saturday's surf report" heading is 56px of visible space, down from 120px.
- R2: The surf report has its own tinted full-width band, different from the background of "Faith that holds".
- R3: The reel is its own full-width dark band, so the surf report ends after "See all series".
- R4: The study and videos cards stay below the reel, each with a tinted header band and a full-width button. A card with nothing to open has no button.

Swell chart (all widths)
- R5: The weeks under the report form one continuous swell, with no gap between weeks, that builds to a peak and eases off.
- R6: Each published week can still be chosen by tap, mouse or keyboard, and shows its report. The chosen week is marked by more than colour.
- R7: A week still to come is drawn dashed, cannot be chosen, and is read out as "Coming".
- R8: It works without JavaScript, for series of up to 13 weeks. Each week is at least 44px wide, and the chart scrolls sideways if they do not fit, without the page scrolling sideways.
- R9: It shows no heights, times or conditions that could pass for surf data.

Start here and beliefs (phone)
- R10: "Start here" is one full-width band with the most emphasis on the page: a larger heading, the four parts as cards, and a full-width "Ask the Word" button ("Talk to someone" while the chat is off).
- R11: "Simple, historic faith" is its own highlighted full-width band, with numbered points, apart from "Start here" and "Meet the writer".

Footer (all widths)
- R12: With the study on, the footer has a "Study" group with a "Bible study" link to `/studies`. With it off, there is no group.
- R13: On a phone the four groups sit two by two: Read, Study, then About, Follow. On desktop they sit in one row beside the logo and verse.
- R14: The study list and study outline still show only the footer's legal text.

Everything
- R15: The words, the order of sections and the `#coming`, `#start`, `#believe` and `#subscribe` links are unchanged.
- R16: From 768px up, nothing changes except the swell chart, the footer group and the reel (R18).
- R17: Both themes meet WCAG 2.2 AA, and the landing page JavaScript and performance budgets still pass.

This week's reel (all widths, added 2026-12-29)
- R18: The landing page plays the new "He got in the water" reel, and before playing shows a frame from it (`reelPoster`) instead of a blank player. A devotional without the setting looks as before.

## Design
- **Bands:** existing tokens only; the tint is the accent mixed into the background, as the study cards mix it. Server components, CSS only, no new dependency.
- **Swell chart:** each week's button holds its own slice of one curve, so the slices join up. The radio buttons stay as they are; only the drawing and its styles change. The small wave beside the report's title stays.
- **Heights:** decoration from one curve in `lib/devotionals/swell.ts`, the same on every visit.
- **Chosen 2026-12-29:** chart A (forecast bars), "Start here" A (accent band), beliefs A (dark band).

## How each constraint is met
| Constraint | Met by |
|---|---|
| Mobile first, both themes | Mockups drawn at 375px in both themes; R1 to R4, R10, R11 |
| WCAG 2.2 AA | R6, R7, R8, R17, axe checks |
| Design system, budgets, no JavaScript for the report | Existing tokens, R8, R17 |
| A drawing, not surf data; our own design | R9; drawn in the site's colours and shapes |
| Footer link follows `STUDIES_ENABLED` | R12 |
| Mockups before code | This stage |

## Open questions from the intent
None.

## Areas of concern
- Four full-width bands in the accent, tint and dark colours make the phone page much bolder than today (owner: Hendrik).
- A series of 8 or more weeks scrolls sideways on a phone, so the whole swell is not seen at once (owner: Hendrik).
- The footer link does not show on the live site while `STUDIES_ENABLED` is off there; not checked (owner: Hendrik).
- Existing tests may expect today's markup and will need updating with each change (owner: Claude).
