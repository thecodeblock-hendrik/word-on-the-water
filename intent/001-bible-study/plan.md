# Plan: Bible study (from intent.md 2026-12-28)
Status: approved

**Target: live on Saturday 2 January 2027**, with the Wind & Sea series, all 17 sessions at once. **Tick each box in section 6 as it is done.** Done so far: the plan and drafts (#218) and the Add to Home Screen banner (#219); steps 1 to 6 (content, pages, stepper, private answers, progress, completion, welcome and PDF guides) are built, behind the flag. Step 7's code is in; what is left is the release itself.

Source material:

- [study-plan.md](study-plan.md): the plan and choices behind the study
- [word_study.html](../../docs/design/bible-study/word_study.html): five flow concepts
- [mark_study.html](../../docs/design/bible-study/mark_study.html): working prototype of the chosen flow (Tide Chart home, Stepper sessions, "One page" switch, group guide). Only session 1 is built in it.

The first drafts (the sessions, `study.yml` and `welcome.md`) are in git history. The app's content is in `apps/web/content/studies/who-then-is-this/`.

## Files that change
`apps/web`: `content/studies/`, `src/lib/studies/`, `src/app/studies/`, `src/content/study.ts`, `src/components/study/`, the Bible reader and bottom bar components (`src/components/bible/`, `src/components/layout/`), `scripts/check-studies.mts`, `scripts/make-guides.mts`, `next.config.ts`, `playwright.config.ts`. Docs: ADR 0015, `privacy.md`, threat model. `.env.example`.

## Order of work

Section 6 below.

## 6. Build steps

Work through the steps in order. Tick each box as it is done, and commit the ticks with the step.

**Rules for every step**

- One branch and one pull request for the whole feature; the branch names below mark stages only. A Conventional Commit per step.
- Tests first: write the test, see it fail for the right reason, then write the code.
- Check at 375px before wider screens, in both themes.
- `STUDIES_ENABLED` stays unset in production until step 7, so merged work is not visible.
- Read the matching guide in `apps/web/node_modules/next/dist/docs/` before using a Next feature.

| Step | Branch | Done when |
|---|---|---|
| 0 | `bible_study` | The plan and drafts are in `main` |
| 1 | `study/1-content` | All 17 sessions load; a broken file fails with a clear message |
| 2 | `study/2-home` | Study list and Tide Chart render; 404 with the flag off |
| 3 | `study/3-one-page` | All 17 sessions readable without JavaScript |
| 4 | `study/4-stepper` | Answers survive a reload and are never sent |
| 5 | `study/5-progress` | Ticks and "Up next" are right after returning |
| 6 | `study/6-pdfs` | 36 PDFs open cleanly on a phone and a computer |
| 7 | `study/7-release` | Live on `wordonthewater.net` |

### Step 0: Plan and drafts

- [x] Read the drafts and prototypes, write this plan
- [x] Record Hendrik's decisions (section 8)
- [x] Commit the drafts and plan, push `bible_study`
- [x] Open a pull request and merge it (#218)

### Step 1: Decision record and content

- [x] Write `docs/adr/0015-bible-study-on-device.md`: no login, answers in `localStorage`, progress in a cookie, the iPhone limit
- [x] Copy `study.yml` and the 17 session files to `apps/web/content/studies/who-then-is-this/`
- [x] Remove status lines, summary tables and "Reviewer checks" from the copies
- [x] Move the reviewer checks to `docs/bible_study_review.md`, one checklist per session
- [x] Turn "Related devotional" lines into devotional slugs; leave out those not written yet
- [x] Show the last session as "Session 16 (the last)"
- [x] Write the welcome, completion and helper text from `welcome.md` into `src/content/study.ts`
- [x] Failing tests: schema and loader, on good files, broken files and the real 17
- [x] Zod schema and loader in `src/lib/studies/` (front matter, the eight sections, the group box)
- [x] Check that `sets` and `sessions` in `study.yml` match the files, and `next` points to a real session
- [x] Add the quote count against the ESV limits (500 verses, half a book, 25% of the text)
- [x] Add `scripts/check-studies.mts` and `pnpm check:studies`
- [x] `make lint typecheck test` passes
- [x] Open the draft pull request for the feature, so CI runs on every push
- [x] Committed and pushed; CI green on the draft pull request

### Step 2: Flag, study list and Tide Chart

- [x] Failing tests: flag on and off, both pages, set and session order
- [x] `isStudiesEnabled()` in `src/lib/studies/flag.ts`
- [x] Add `STUDIES_ENABLED` to `.env.example`
- [x] Set it to `0` on the first e2e server and `1` on the second, in `playwright.config.ts`
- [x] Add the content folder to `outputFileTracingIncludes` in `next.config.ts`
- [x] `/studies` page: one card for the study
- [x] `/studies/who-then-is-this`: header, anchor verse, five sets on a path
- [x] Progress ring in SVG (no inline styles), showing 0 of 17 for now
- [x] "About this study" text on the page
- [x] Bottom bar shows Shore in place of Devotional on study home pages
- [x] e2e: pages load with no CSP errors, 404 with the flag off, axe passes
- [x] `make lint typecheck test e2e` passes
- [x] Checked at 375px in Dawn patrol and Night swell
- [x] Committed and pushed; CI green on the draft pull request

### Step 3: Session pages, one-page view

- [x] Failing tests: session page renders every section; unknown session gives 404
- [x] `/studies/who-then-is-this/session-NN` with all seven sections and Go Deeper
- [x] "For groups" text stays off this page (it belongs to the guide)
- [x] Section chips that jump to each section
- [x] Read It button to `/bible/esv/mark/N`, or the BSB when the ESV is off, with the right verses for 14a and 14b
- [x] "Your study" way back in the Bible reader's bar, like "Your chat"
- [x] Related devotional link only when that devotional is published
- [x] Crossway notice and esv.org link on the session page
- [x] Hide the bottom bar on session pages
- [x] Previous and next session links
- [x] e2e: readable without JavaScript, Read It and back, axe passes, no horizontal overflow
- [x] `make lint typecheck test e2e` passes
- [x] Checked at 375px in both themes
- [x] Committed and pushed; CI green on the draft pull request

### Step 4: Stepper and private answers

- [x] Failing tests: answer storage (normal, unavailable, full, damaged data)
- [x] Failing tests: stepper (Next, Back, skip, step in the URL, focus on the heading)
- [x] Answer storage in `src/lib/studies/answers.ts`
- [x] Answer boxes with visible labels, "Saved" message and "Saved on this device only"
- [x] Session intro: the seven steps with times, and the main button
- [x] Stepper with the swell progress line; Look Closer shows one question at a time
- [x] Steps or One page switch, kept in a cookie, staying on the same section
- [x] Without JavaScript the one-page view still shows everything
- [x] "Delete my answers" button, with a confirm step on the page (no browser dialog)
- [x] e2e: answers survive a reload; no request carries answer text
- [x] e2e: the phone's Back button goes back one step
- [x] Reduced motion respected
- [x] `make lint typecheck test e2e` passes
- [x] Hendrik tries the preview on a phone
- [x] Committed and pushed; CI green on the draft pull request

As built: each step is a link (`?step=`), the server renders which section shows, and all sections stay in the HTML. On one page the Steps or One page switch is pinned to the foot of the screen, so a switch starts from the section being read. "Delete my answers" is on the study home and on each session's intro and one-page view.

Brought forward from step 7 after the phone check: the "Bible study" link in the phone menu, behind the flag (the desktop header overflows by 75px at 1024px with a ninth link: decide in step 7). The home screen app opens on the start page with no address bar, so the study could not be reached from it.

### Step 5: Progress, completion and welcome

- [x] Failing tests: progress cookie (read, write, bad values ignored), up next, reopened session
- [x] Progress cookie and "Mark as done" Server Action
- [x] Ticks, ring and "Up next" on the Tide Chart
- [x] Completion screen: this week's step, memory verse, next session
- [x] Different completion text after session 16
- [x] Reopened session: "Completed" banner, saved answers, "Go through it again"
- [x] "Copy my answers" on the completion screen
- [x] Welcome on the first visit (a card since step 7)
- [x] "Add to Home Screen" card on the completion screen and study home ([design](../../docs/design/install-app/pwa_notice.html), option A), with the iPhone steps, the warning that Safari answers do not move across, and "Copy my answers"
- [x] Session intro note above "Paddle out" (iPhone and iPad in a browser, no answers yet): add to the home screen before you start, with "Show me how" and "Not now"
- [x] Card and note say "add it before you start" with no answers, and "Copy my answers" first once answers are saved
- [x] Card hidden when opened from the home screen; "Not now" hides it for 7 days
- [x] e2e: finish a session, return, see the tick and answers
- [x] `make lint typecheck test e2e` passes
- [x] Committed and pushed; CI green on the draft pull request

As built: the home screen card and note show on iPhone and iPad browsers only (Android has the site's own banner, which now stays off the study home on iPhone and iPad alone). On the completion screen "Copy my answers" is the screen's own button, not repeated in the card. "Copy my answers" copies every answer in the study. For step 7: from 1024px wide (an iPad held sideways) the header has no study link.

### Step 6: PDF group guides

- [x] Any corrections from the session reviews and ESV checks (done, section 5) are in the content files
- [x] Failing tests: guide page content, download route (flag, unknown file), stale PDF check
- [x] Guide page per session: full session, writing lines, group box, ESV notice
- [x] Whole-study guide page with a cover page
- [x] Print styles in the Dawn patrol palette, with sensible page breaks
- [x] Both guide pages are `noindex` and not linked
- [x] `scripts/make-guides.mts` and `pnpm make:guides` (A4 and US Letter)
- [x] It records a hash of each source; `check:studies` fails when a PDF is out of date
- [x] Generate and commit the 36 PDFs
- [x] Download route that respects the flag, with the files traced in `next.config.ts`
- [x] Download buttons on the intro, completion screen and study home
- [x] Open a sample on iPhone, Android and a computer, in the browser and in the installed app; print one page on paper
- [x] `make lint typecheck test e2e` passes
- [x] Committed and pushed; CI green on the draft pull request

As built: the hash covers each session file, `study.yml` and the cover wording, so a change to the guide's layout needs `pnpm make:guides` by hand. A unit test runs the same check as `check:studies`, so CI fails on a stale or missing PDF. `make:guides` reads a running production build (start it with `STUDIES_ENABLED=1` and `ESV_ENABLED=0`). A session's guide is four A4 pages; the 36 files are 7 MB.

### Step 7: Release

- [x] "Bible study" link in the header and menu, shown only with the flag on
- [x] Landing page card; measure the JavaScript budget (about 330 bytes spare)
- [x] Sitemap, page metadata, canonical URLs
- [x] Privacy policy (`src/content/privacy.ts`, new date) and `docs/privacy.md`
- [x] Threat model: the new cookies and device storage
- [x] Add the study home and one session to `lighthouserc.json`, with the flag on
- [x] Update `CLAUDE.md` and `README.md`
- [x] `make lint typecheck test e2e` and `pnpm check:studies` pass
- [x] Pull request green and merged
- [ ] Set `STUDIES_ENABLED=1` in the Vercel `wotw-web` project (Hendrik)
- [ ] Promote the production deployment (Hendrik)
- [ ] Smoke test on the live site: finish session 1 on a real phone, download a PDF
- [x] VoiceOver or TalkBack pass through one session
- [ ] Note the result here

As built (28 December):
- Header: nine links do not fit at 1024px, so while studies are on the menu button stays until 1280px (Hendrik's choice). With studies off nothing changes.
- The welcome is a card on the study home, not a pop-up (Hendrik's choice). The pop-up painted only once the script ran: Lighthouse measured 3.8s on a first visit against a 2s budget, and the card measures 1.7s. It works without JavaScript. It shows on every visit until the study is started: Paddle out pressed, an answer written (`study-started`, a year) or a session finished. "Look around first" goes down to the sessions and keeps the card (Hendrik's choice).
- Landing page JavaScript with studies on: unchanged (168,790 bytes, 170 spare).
- Lighthouse run locally puts the devotional page at 2.2s with studies on or off; CI passes it.

Checked and reported as passing by Hendrik on 28 December: the group guide PDFs and the screen reader pass.

### Step 8: Site-wide Add to Home Screen banner (built first, decided 26 December)

Separate from the study, on its own branch `pwa_notice`. The iPhone steps open inside the banner, and the menu link goes to a `/install` page with the steps (both cost almost no JavaScript). The loader adds 187 bytes to the landing page. Design: [pwa_notice.html](../../docs/design/install-app/pwa_notice.html), "Chosen".

- [x] Measure the landing page JavaScript cost of a lazy-loaded banner; if it does not fit, agree a new limit (ADR 0010) before building
- [x] Failing tests: when the banner shows and hides
- [x] Never shown when opened from the home screen, on screens 1024px and wider, or inside another app's browser
- [x] Not shown on study session pages (do this with Step 3)
- [x] On Android, shown only when the browser offers installing; "Add" opens its install box
- [x] On iPhone, "Show me how" opens the steps
- [x] Appears after a little scrolling, above the bottom bar, without moving the page
- [x] Close hides it for that visit only (changed from 7 days after the phone test); "I've already added it" hides it for good in that browser
- [x] "Add to Home Screen" link in the menu
- [x] Privacy policy and `docs/privacy.md` mention the stored choice
- [x] e2e and axe pass locally (Firefox runs only in CI)
- [x] Lighthouse and all six browsers pass in CI
- [x] Real-phone check of the wording, steps and detection on iPhone and Android
- [x] Pull request green and merged, then promoted (Hendrik)

Changed in step 4: the banner stays off study session pages, where it covered the Steps or One page switch and the Back and Next buttons.

### Also due on 2 January (not part of the study)

- [ ] Wind & Sea email banner (`emailBanner` in its `series.yml`)
- [ ] Weekly Kit draft for Wind & Sea week 1
- [x] Confirm the series and archive pages are promoted

### Schedule to 2 January

Re-planned 28 December.

| Day | Code | Hendrik |
|---|---|---|
| Mon 28 and Tue 29 Dec | Steps 1 to 3 | Supply the hero photo if wanted |
| Wed 30 Dec | Steps 4 and 5 | Try the preview on a phone |
| Thu 31 Dec | Steps 6 and 7 | Open a sample PDF |
| Fri 1 Jan | Fixes only | Real-phone checks, set `STUDIES_ENABLED=1`, promote |

The 17 session reviews and ESV quote checks are done (reported 28 December). A later correction means editing the file and rebuilding the PDFs.

## Risks
- Five days for seven steps, with one pull request merged at the end.
- One PR for the whole feature (decided 2026-12-28), so review it in commit-sized steps.
- The landing card may not fit the JavaScript budget.

## Proof
- [x] R1: schema and loader unit tests on good, broken and real files
- [x] R2: unit and e2e tests with the flag on and off
- [x] R3: e2e with JavaScript off
- [x] R4: stepper unit and e2e tests
- [x] R5: storage unit tests; e2e that no request carries answer text
- [x] R6: progress cookie tests
- [x] R7: unit tests for delete and copy
- [x] R8: download route and stale PDF tests
- [x] R9: notice tests and the quote count in `pnpm check:studies`
- [x] R10: entry point tests with the flag on and off
- [x] R11: unit and e2e tests for the welcome, completion screen and reopened session
- [x] R12: e2e that switching keeps the place and the choice survives a reload
- [x] R13: unit tests for the chapter link (ESV on and off, 14a and 14b); e2e for Read It and back
- [x] R14: axe on each study page; checks at 375px in Dawn patrol and Night swell and with reduced motion; VoiceOver or TalkBack pass
- [x] R15: tests for when the card and note show, what they say, hide and return; real iPhone check of the wording

---

Design notes. Section numbers are from the original plan.

## 1. Scope

**Version 1**

- Study list, study home (Tide Chart), welcome, session intro, seven-step stepper, one-page view, completion, reopened session
- All 17 sessions
- Private answers and progress, kept on the reader's device
- Ready-made PDF group guides, per session and for the whole study
- No login
- Behind `STUDIES_ENABLED=1`, like the Bible reader and videos

**Later, not version 1:** accounts and sync, Crew mode, verse margin "buoys", audio, voice notes, reminders, verse cards, a "My log" page, offline use.

**Success:** someone on a phone can start session 1, answer or skip, finish, come back days later, see the tick and their answers, and download the group guide. No answer ever leaves the device.

## 2. Key decisions (recommended)

| Topic | Recommendation | Why |
|---|---|---|
| Content | Markdown and YAML in `apps/web/content/studies/<slug>/`, checked by Zod | Same as devotionals: no database, publishing is a pull request |
| Backend | None. No API or database change | Nothing needs to be stored server-side |
| Answers | `localStorage`, never sent | They can reveal religious belief (special category). The safest data is the data we do not collect |
| Progress (done ticks) | A first-party cookie set by a Server Action | The server can draw the Tide Chart with no flash, and it lasts longer than script storage on iPhone |
| Steps and one page | One server-rendered page with all seven sections; the stepper shows one at a time | Works without JavaScript, search engines see the text, switching keeps your place |
| Login | None. The study is open to everyone | No personal data to hold, and nothing to slow a newcomer down |
| Group guide | Ready-made PDFs, A4 and US Letter, made from a print page by a script using the Playwright we already have, and committed | One tap on a phone, no new dependency and nothing generated on the server |
| Reading the chapter | Link to our own Bible reader, with a "Your study" way back | The reader exists and handles the ESV rules |
| Navigation | A "Bible study" menu link and a landing page card. No new bottom-bar tab | Three tabs today and Prayer is already planned as the fourth |
| Record | ADR 0015: study answers and progress stay on the device | CLAUDE.md asks for an ADR when data handling changes |

### One limit to accept

Safari on iPhone can delete `localStorage` for a site not visited in about seven days of browser use. A self-paced study is exactly that case. Installed home-screen apps are far less affected, and the server-set progress cookie is not capped in the same way. So in version 1 **ticks should survive, answers might not** (accepted 26 December). Say so beside the answer boxes ("Saved on this device only"), and offer "Copy my answers" on the completion screen. Adding the site to the home screen helps only **before** answers are written: on iPhone the home screen app gets a one-time copy of cookies but not of `localStorage`, so someone who adds it later keeps the ticks and sees empty answers. The notice must say so. Real durability needs accounts, which can reuse the planned magic-link sign-in ([login_plan.md](../../docs/login_plan.md)). Confirmed on an iPhone on 28 December: answers written in Safari do not appear in the home screen app. So the advice is also given on the session intro, before anything is written (R15). Whether the ticks cookie is copied is still to be checked, in step 5.

## 3. Pages

| Route | Page | Bottom bar |
|---|---|---|
| `/studies` | List of studies (one for now) | Site bar |
| `/studies/who-then-is-this` | Study home: progress ring, anchor verse, Tide Chart of five sets | Site bar, Shore in place of Devotional |
| `/studies/who-then-is-this/session-01` | Intro, then steps or one page; completion | Hidden (the session has its own Back and Next) |
| `/studies/who-then-is-this/session-01/guide` | Print page the PDF is made from (not linked, `noindex`) | Hidden |
| `/studies/who-then-is-this/guide` | Print page for the whole study (same) | Hidden |

- PDFs live in `content/studies/<slug>/downloads/` and are served by a route that respects the flag. `pnpm make:guides` rebuilds them, and `check:studies` fails if a session changed after its PDF was made.
- The current step is in the URL (`?step=look`), so the phone's Back button works. Answers are never in a URL.
- The Steps or One page choice is kept in a cookie so the server renders the right one.

## 4. Fitting the existing app

The prototype shows the flow, not production code. These need care:

- **CSP.** No inline `style` attributes, no Google Fonts, no inline handlers. Draw the progress ring in SVG. Use our tokens and fonts.
- **Landing page JavaScript budget.** About 330 bytes of headroom. A new menu link and card must be measured in the first pull request that adds them.
- **ESV notice.** Session pages are full screen, so they must show the Crossway notice and the esv.org link themselves, as the Bible reader does.
- **ESV limits.** A check should count quoted verses against the 500-verse, half-a-book and 25% of the text rules, including the whole-study guide.
- **Read It link.** `/bible/esv/mark/<n>` when the ESV is on, otherwise the BSB, with a note that the quotes are ESV. Sessions 14a and 14b need `?v=1-31` and `?v=32-72`.
- **Listen.** We have no audio. Link to esv.org or leave the button out.
- **Related devotionals.** Show a link only when that devotional exists and is published. Today only the two Wind & Sea ones are written.
- **Accessibility (WCAG 2.2 AA).** 44px targets, labelled answer boxes, focus moves to the step heading on Next, progress readable by screen readers, reduced motion respected.
- **Privacy.** Update `docs/privacy.md`, `src/content/privacy.ts` and the threat model (new cookies, device storage). A "Delete my answers" button, and a note about shared devices. No answer text in analytics or Sentry.

## 5. Content work

The session files are very consistent (all 17 have the same eight sections, three "Think about it" questions, a reading split and three extra questions), so they can be parsed strictly.

**File changes when moved into the app**

- Keep the app text and the "For groups" box.
- Remove the status lines, the summary table and "Reviewer checks" from the published files; track reviews in `docs/`.
- Give "Related devotional" a devotional slug instead of free text.
- Turn `welcome.md` into typed copy in `src/content/study.ts`.
- `study.yml` stays almost as it is.

**To settle before release (Hendrik)**

- [x] Review all 17 sessions (done, reported 28 December).
- [x] Check every ESV quote word for word on esv.org (done by Hendrik, reported 28 December).
- [x] Theological review of the flagged notes: divorce (10), demons and illness (5, 9), the cry from the cross (15), the longer ending (16). (Settled 28 December.)
- [x] Lineup stories: Jess and Maya are made up but read as real. Replace them or make that clear. (Settled 28 December.)
- [x] Session numbering: the last file says "Session 16 of 17". Recommended: show "Session 16 (the last)" and count progress as x of 17. (Settled 28 December.)
- [ ] Hero photo in two palettes (not supplied). Build with a gradient, as the prototype does.
- [x] `study-plan.md` linked to `devotion_process.md`, which is not in the repository (link removed).

**Public repository:** the drafts and leader's notes are committed before review (agreed 26 December).

## 7. Testing

- **Unit:** schema and loader (on the real files), progress cookie (bad values ignored), answer storage (storage unavailable or full), next session and set logic.
- **E2E:** start to finish on the six projects, resume after reload, view switch keeps the place, flag off, no request carries answer text, no CSP errors.
- **Accessibility and speed:** axe on each new page; add the study home and one session to Lighthouse CI.
- **By hand:** VoiceOver and TalkBack, opening the PDFs on a phone, storage behaviour on a real iPhone.

## 8. Decisions and open questions

Decided by Hendrik, 26 December 2026:

- Answers stored on the device, no login.
- Ready-made PDF downloads.
- Live by Saturday 2 January 2027, the whole study at once.
- The drafts may be committed to the public repository.
- Add to Home Screen: a card in the study (Step 5) and a site-wide banner for anyone who has not added the site (Step 8).

Decided 28 December 2026:

- The 2 January date stays.
- The quotes stay ESV if the ESV reader is off; the reader falls back to the BSB.
