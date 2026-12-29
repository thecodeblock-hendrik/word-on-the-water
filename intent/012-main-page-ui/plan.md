# Plan: Main page UI enhancements (from intent.md 2026-12-29)
Status: approved

All in `apps/web`. No API, database or dependency change. The only content change is this week's reel
(R18). Styling is CSS classes only, so no JavaScript is added.

## Files that change
| File | Change |
|---|---|
| `src/components/sections/about.tsx` | Less space below, on phones |
| `src/components/sections/styles.ts` | Classes for blocks that run edge to edge on phones |
| `src/components/sections/coming.tsx` | On phones: surf report on a tinted band, then the reel, then the cards with a header band and button |
| `src/components/sections/reel.tsx` | On phones, a full-width dark band with square corners |
| `src/components/sections/surf-report.tsx` | One swell of bars across the weeks, with no gaps |
| `src/lib/devotionals/swell.ts` | The bar heights for one week of the series, from one curve |
| `src/components/sections/start.tsx` | On phones, the accent band; dark full-width button |
| `src/components/sections/beliefs-founder.tsx`, `beliefs.tsx` | On phones, beliefs as a dark band with numbered points |
| `src/components/sections/founder.tsx` | Takes its phone inset from the section |
| `src/app/globals.css` | A focus ring that shows on the accent band |
| `src/components/layout/footer.tsx` | "Study" group while the study is on; five columns on desktop |
| `src/content/landing.ts` | The "Study" group's title and link |
| `src/lib/devotionals/{schema,load}.ts`, `content/[kind]/.../route.ts`, `reel.tsx` | An optional `reelPoster` image, served and shown before the reel plays |
| `content/devotionals/advent-05-*`, `_template` | The new reel's link and its poster frame |
| `docs/architecture.md` | The surf report's description (section 9) and the reel poster |
| `tests/unit/{swell,coming,footer}.test.*`, `tests/e2e/{landing,footer}.spec.ts` | Tests for R1 to R17 |

## Order of work
Each step: failing test first, then code, then `pnpm vitest run`, then one commit. A box is ticked
in the commit that finishes its step.

- [x] 1. Footer Study group (R12 to R14).
- [x] 2. Swell chart (R5 to R9).
- [x] 3. Spacing, surf report band, reel band and cards (R1 to R4).
- [x] 4. "Start here" and beliefs bands (R10, R11).
- [x] 5. `make lint typecheck test e2e`.
- [x] 6. Screenshots at 375px, 768px and desktop in both themes, compared with the mockups and with
      today's page at 768px and desktop (R15 to R17).
- [x] 7. Push and open the PR, with CI green.
- [x] 7a. New reel and its preview frame, asked for after the PR opened (R18).
- [x] 8. Review in a new session.
- [x] 9. Merge, only with approval.
- [x] 10. Release, only with approval.

## Decisions within the spec
- Phone changes use `max-md:` classes on the same markup, so tablet and desktop keep today's look.
- "Beliefs and founder" stays one section in the page; on phones only its two halves look separate.
- The chosen week keeps today's solid light block, not the mockup's faint one: it is much easier
  to see, so it marks the week by more than colour (R6).
- The small wave beside the report's title stays as it is.
- The bars are SVG inside each week's label, so choosing a week works as it does now.

## Risks
- The default focus ring is the accent colour, so it would vanish on the accent band: check keyboard
  use on "Start here" (R17).
- Text and links on the accent and tint bands may miss AA contrast in one theme: axe checks both.
- With no gaps, a 13 week series must still give 44px a week and scroll inside the card.
- The end-to-end server has the study off by default, so the footer link is tested on the second
  server, which has it on.
- Playwright's Firefox does not launch locally, so CI covers it.

## Proof
- [x] R1: e2e at 375px: 56px from the end of "Faith that holds" to the report's heading
- [x] R2, R3: e2e: the report and reel bands are full width with their own backgrounds; screenshots
- [x] R4: unit: each card keeps its link; e2e: the button is full width at 375px
- [x] R5, R9: unit: the bar heights form one curve across the weeks; no numbers but week and date
- [x] R6, R7: existing unit tests for choosing and coming weeks, updated; screenshots
- [x] R8: e2e: each week is at least 44px wide, with no sideways page scroll
- [x] R10, R11: e2e: both bands are full width at 375px; screenshots
- [x] R12, R14: unit and e2e: the group and link with the study on, neither with it off
- [x] R13: e2e: two columns on a phone, one row on desktop
- [x] R15: existing content, anchor and hero tests pass
- [x] R16: e2e: no band background at 768px; screenshots against today's page
- [x] R17: axe in light and dark with the study on, at 375px; Lighthouse and the JavaScript budget in CI
- [x] R18: unit: the poster is served and set on the player; screenshot at 375px

Run on 2026-12-29: `make lint typecheck test` passed (671 API, 1434 web) with a non-test Turnstile
key set for the run. Playwright passed 1702 on five projects. At 768px and 1280px the sections
were compared with `main` pixel by pixel: apart from image smoothing, only the chart differs.
