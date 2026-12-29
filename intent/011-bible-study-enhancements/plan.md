# Plan: Bible study enhancements (from intent.md 2026-12-29)
Status: approved

All in `apps/web`. No API, database, content or dependency change.

## Files that change
| File | Change |
|---|---|
| `src/components/layout/footer.tsx` | Hide the upper part on pages marked `data-legal-footer`, and trim the space above the legal text |
| `src/app/studies/page.tsx` | Mark `data-legal-footer`; study card with a header band |
| `src/app/studies/[slug]/page.tsx` | Mark `data-legal-footer` |
| `src/components/study/set-path.tsx` | One card per set, "n of m done" |
| `src/components/study/study-card.ts` (new) | The shared card: tinted header band and body |
| `src/components/study/session-section.tsx` | Use the card, with number, name and short description |
| `src/components/study/step-list.tsx` | Step list in a card |
| `src/components/study/bible-button.tsx` (new) | Link to the passage that remembers the way back |
| `src/components/study/view-switch.tsx` | Steps / One page and the Bible button in one control |
| `src/components/study/step-buttons.tsx` | Hold the control above Back and Next |
| `src/app/studies/[slug]/[session]/page.tsx` | Place the control in the floating block; pass the passage |
| `src/components/study/guide-links.tsx` | On a phone, both paper sizes under the label |
| `src/app/globals.css` | Room below a focused control, so the floating block never hides it; no pinning on short screens |
| `tests/unit/*`, `tests/e2e/studies.spec.ts` | Tests for R1 to R15 |

## Order of work
Each step: failing test first, then code, then `pnpm vitest run`, then one commit.

1. Footer (R1 to R3).
2. Bible button and floating control (R7 to R12).
3. Section cards, in one page and step view (R4 to R6).
4. Study list, outline and intro cards (R13, R14).
5. `make lint typecheck test e2e`, then screenshots at 375px, 768px and desktop in both themes against the mockups (R15).
6. Push, open the PR and review it. Merge and release only with approval.

## Decisions within the spec
- The legal text stays in the footer's dark band. The mockup draws it on the page background; keeping the one shared footer means its text and links cannot drift.
- "Go Deeper" is not one of the seven steps, so its card has a name and no number.
- The completion screen gets no floating control, as it has none today.
- On a screen 500px high or less, the control and Back / Next are not pinned: they scroll with
  the page, because pinned they took 179px (from review of PR #227).
- The section links wrap from the `sm` width up; only phones scroll them sideways.
- The group guides use their own components, so the PDFs do not need rebuilding.

## Risks
- The floating block is taller and could cover a focused answer box: check keyboard use at 375px (WCAG 2.2, focus not obscured).
- Three items in the control must fit at 320px.
- The step heading takes focus on each step; the new card must keep its id.
- Playwright's Firefox does not launch locally, so CI covers it.

## Proof
- [x] R1, R2: e2e: on both pages the footer links are hidden, the ESV notice and privacy link visible
- [x] R3: existing footer e2e tests pass unchanged
- [x] R4, R13: unit: each section has its number and description; screenshots
- [x] R5: e2e: no sideways page scroll at 375px
- [x] R6: existing section, view switch and "Mark as done" tests pass
- [x] R7, R7a: unit: the control is in the intro, step and one-page views; screenshots
- [x] R8, R11, R12: unit: address, accessible name, hidden with the Bible off; e2e: works without JavaScript
- [x] R9, R10: e2e: from a step and from one page, "Your study" returns to the same place with the answer kept
- [x] R14: unit: the count per set
- [x] R15: existing axe tests in light and dark pass; screenshots

Run on 2026-12-29: `make lint typecheck test` passed (671 API, 1429 web) with a non-test
Turnstile key set for the run, as the local test key fails two production settings tests.
Playwright passed 1647 on five projects. R9 and R10: the kept answer is checked from a step;
from one page only the place is checked. R15: screenshots were spot-checked against the mockups.
