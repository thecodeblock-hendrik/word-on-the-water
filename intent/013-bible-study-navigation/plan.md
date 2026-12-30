# Plan: Bible study navigation (from intent.md 2026-12-30)
Status: approved

All in `apps/web`, plus documents. No API, database, content or dependency change.
Source: [spec.md](spec.md).

## Files that change
Paths are under `apps/web` unless they start with `docs/`.

| File | Change |
|---|---|
| `src/lib/studies/place.ts` (new) | The place: cookie name, parse against the study, address of a saved place, save from the browser |
| `src/lib/studies/saved-progress.ts` | Read the place on the server; none for a finished session |
| `src/lib/studies/reading.ts` (new) | "Section on screen", moved out of the view switch so both can use it |
| `src/components/study/save-place.tsx` (new) | Client component: writes the place on a step, or on scroll in one page |
| `src/components/study/view-switch.tsx` | Use the moved function |
| `src/app/studies/[slug]/[session]/page.tsx` | Save the place; "In progress" on the intro; pass "You are here" |
| `src/components/study/step-list.tsx` | The step in progress marked and linked |
| `src/components/study/step-buttons.tsx` | "Continue: <step>" and "Start again" on the intro |
| `src/components/study/session-section.tsx` | "You are here" mark |
| `src/lib/actions/study-done.ts` | Remove the place when that session is marked done |
| `src/components/study/set-path.tsx` | "In progress" row and its link |
| `src/app/studies/[slug]/page.tsx` | Read the place and pass it on |
| `src/app/studies/page.tsx` | "In progress" and "Continue study"; reads cookies, so becomes async |
| `src/components/study/fresh-place.tsx` (new) | Added in step 9: fetch a page again when Back shows one drawn with an older place |
| `src/components/study/answer-box.tsx` | Added after CI: holds the box's room before the script runs |
| `src/content/privacy.ts`, `docs/privacy.md` | The `study-place-...` cookie |
| `docs/threat-model.md`, `docs/adr/0015-bible-study-on-device.md` | The new cookie, beside the done ticks |
| `tests/unit/*`, `tests/e2e/studies.spec.ts` | Tests for R1 to R19 |

## Order of work
Each step: write the test, see it fail for the right reason, write the code, run `pnpm vitest run`,
tick the boxes, commit. Stop after each step so it can be checked.

### Step 1: The place (R15, R16)
- [x] Failing unit tests for parsing: valid value, unknown session or section, bad question, empty
- [x] Failing unit tests for the address: step view with question, one page, Go Deeper under Pray
- [x] `place.ts`
- [x] Server read in `saved-progress.ts`, with a test that a finished session gives no place (R5)
- [x] Tests pass; commit

### Step 2: Save the place in the step view (R1, R3, R4)
- [x] Failing tests: a step saves it, the intro and a finished session do not
- [x] `save-place.tsx` and its use on the session page
- [x] Tests pass; commit

### Step 3: Remove the place when a session is done (R5)
- [x] Failing test: marking the session in progress removes it; marking another keeps it
- [x] Change `study-done.ts`
- [x] Tests pass; commit

### Step 4: Study outline (R8 to R11)
- [x] Failing tests: "In progress" label and address in each view; no "Up next"; unchanged with no place
- [x] Change `set-path.tsx` and the study page
- [x] Tests pass; commit
- [x] You try it: stop part way through a session, open the outline and carry on

### Step 5: List of studies (R6, R7)
- [x] Failing tests: "Continue study" with a place or some sessions done; "Open the study" with none or all done
- [x] Change the list page
- [x] Tests pass; commit

### Step 6: Session intro (R12), done before step 5 after trying step 4
- [x] Failing tests: the marked step, "Continue: <step>" and "Start again" only for the session in progress
- [x] Change `step-list.tsx`, `step-buttons.tsx` and the session page
- [x] Tests pass; commit
- [x] You try it: Close, then carry on from the list of steps

### Step 7: One-page view (R2, R13, R14)
- [x] Failing tests: nothing saved above the first section, the section saved on scroll, "You are here" on the saved one
- [x] Move "section on screen" to `reading.ts`
- [x] Scroll saving and the mark
- [x] Tests pass; commit
- [x] You try it: scroll, leave, carry on; then switch views

### Step 8: Privacy and documents (R18)
- [x] Failing privacy content test for `study-place-...`
- [x] Privacy page, `docs/privacy.md`, `docs/threat-model.md`, ADR 0015
- [x] Tests pass; commit

### Step 9: Browser tests and checks (R17, R19)
- [x] E2E: leave a step and carry on from the list and the outline (`STUDIES_ENABLED` server)
- [x] E2E: the same on one page, including the last section, Pray
- [x] E2E: the browser's and the site's Back show the current label, not an old one
- [x] E2E: without JavaScript the pages work and no place is saved
- [x] E2E: the place is not in any request body, and holds no answer text
- [x] Axe in light and dark, no sideways scroll at 375px
- [x] `make lint typecheck test e2e`
- [x] Screenshots at 375px, 768px and desktop, light and dark, against the mockup
- [x] Commit

### Step 10: Release
- [ ] Push and open the PR, with your approval
- [ ] Review against `REVIEW.md` in a fresh session
- [ ] Merge when every check is green, with your approval
- [ ] Promote production by hand, with your approval

## Decisions within the spec
- The place is one value: `<session>.<section>.<question>`. A study sets one cookie.
- A finished session is filtered out when the place is read, as well as not saved.
- The one-page view saves only on scroll, so opening a page does not overwrite the place.
- "You are here" comes from the place read when the page was made.

## Found while building
- The new words are written in the components, not in `src/content/study.ts` as first planned.
- Review of PR #230: switching views lost the Look Closer question and, from the intro, the saved section; the held room for an answer box was a fixed 98px, too small with a larger browser font. Fixed on `fix/study-place-review`. Not fixed: a tab left open from before a session was marked done can save that session again.
- In CI, WebKit saved Paddle Out over Pray: answer boxes appeared after the jump to the section and pushed it past the reading line. The box's room is now held from the start; a browser test delays the scripts to prove it.
- The global reduced-motion rule gives every style a 0.01ms transition, so WebKit can be measured with initial values (black text, 16px). The new tests do not switch reduced motion on.
- Back showed the old label and link: Next reuses pages on Back, and `refresh` is what drops them (bundled docs, `refresh.md`). The browser writes the place without telling Next, so the list, study, intro and one-page screens compare the place they were drawn with against the cookie and refresh only when it differs.

Local check results, 2026-12-30:
- Lint and type check pass. 1,477 web unit tests and the API tests pass, the latter with `TURNSTILE_SECRET_KEY` overridden for two tests (the local `.env` holds a Cloudflare test secret).
- Browser tests: 1,756 passed, 515 skipped, 303 failed, all in desktop Firefox, which does not launch on this Mac. CI covers it.

## Risks
- Next may reuse a cached outline after Back, showing an old label. Step 9 tests it; if it does, find the cause before changing anything.
- A short last section may not reach the reading line. Step 9 tests Pray.
- Jumping with the section links scrolls, so it moves the place. That matches "the last section you were on".
- The list of studies becomes a page that reads cookies. It is already made per request (CSP nonce).
- `apps/web/AGENTS.md` has an uncommitted change from before this feature. It stays out of these commits.

## Proof
- [x] R1, R3, R4: unit (step 2), e2e
- [x] R2, R13, R14: unit (step 7), e2e
- [x] R5: unit (steps 1 and 3)
- [x] R6, R7: unit (step 5), e2e
- [x] R8 to R11: unit (step 4), e2e
- [x] R12: unit (step 6)
- [x] R15, R16: unit (step 1), e2e request check
- [x] R17: e2e without JavaScript
- [x] R18: privacy content test
- [x] R19: axe, 375px scroll test, screenshots
