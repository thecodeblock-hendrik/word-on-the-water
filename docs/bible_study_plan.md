# Bible study: implementation plan

Plan for a Bible study section in the app, starting with **Who Then Is This?** (Mark, 17 sessions). Written 26 December 2026. **Plan only: nothing is built.**

**Target: live on Saturday 2 January 2027**, with the Wind & Sea series, all 17 sessions at once.

Source material, in [word-on-the-water-mark-study](word-on-the-water-mark-study/):

- `content/studies/mark/`: `study-plan.md`, `study.yml`, `welcome.md` and `session-01.md` to `session-16.md` (14a and 14b)
- `website/word_study.html`: five flow concepts
- `website/mark_study.html`: working prototype of the chosen flow (Tide Chart home, Stepper sessions, "One page" switch, group guide). Only session 1 is built in it.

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
| Record | ADR 0014: study answers and progress stay on the device | CLAUDE.md asks for an ADR when data handling changes |

### One limit to accept

Safari on iPhone can delete `localStorage` for a site not visited in about seven days of browser use. A self-paced study is exactly that case. Installed home-screen apps are far less affected, and the server-set progress cookie is not capped in the same way. So in version 1 **ticks should survive, answers might not** (accepted 26 December). Say so beside the answer boxes ("Saved on this device only"), suggest adding the site to the home screen, and offer "Copy my answers" on the completion screen. Real durability needs accounts, which can reuse the planned magic-link sign-in ([login_plan.md](login_plan.md)). Verify the current Safari behaviour on a real phone in step 4.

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

- [ ] Review all 17 sessions (all are "awaiting review").
- [ ] Check every ESV quote word for word on esv.org. The "All quotes checked" lines sit under "Reviewer checks" and `study-plan.md` says key verses were quoted from memory, so treat them as **not yet checked**. Claude cannot do this: Crossway bars AI use of the text.
- [ ] Theological review of the flagged notes: divorce (10), demons and illness (5, 9), the cry from the cross (15), the longer ending (16).
- [ ] Lineup stories: Jess and Maya are made up but read as real. Replace them or make that clear.
- [ ] Session numbering: the last file says "Session 16 of 17". Recommended: show "Session 16 (the last)" and count progress as x of 17.
- [ ] Hero photo in two palettes (not supplied). Build with a gradient, as the prototype does.
- [ ] `study-plan.md` links to `devotion_process.md`, which is not in the repository.

**Public repository:** the drafts and leader's notes are committed before review (agreed 26 December).

## 6. Build steps

One branch and pull request each, tests first, checked at 375px before wider screens. The flag stays off in production until step 7.

| # | Step | Done when |
|---|---|---|
| 1 | ADR 0014, content in `content/studies`, schema, loader, `pnpm check:studies` | All 17 sessions load; a broken file fails with a clear message |
| 2 | `STUDIES_ENABLED`, study list and Tide Chart (no progress yet) | Pages render in both themes; 404 with the flag off |
| 3 | Session page, one-page view only, ESV notice, Read It and "Your study" return | All 17 readable without JavaScript |
| 4 | Stepper, answers in `localStorage`, delete answers | Answers survive a reload; nothing is sent over the network (e2e test) |
| 5 | Mark as done, progress cookie, completion, reopened session, welcome | Ticks and "Up next" correct after returning |
| 6 | Guide print pages, `pnpm make:guides`, download buttons | 36 PDFs (17 sessions and the whole study, A4 and Letter) open cleanly on iPhone, Android and desktop |
| 7 | Menu link, landing card, sitemap, metadata, privacy, threat model, budgets, release | All CI checks and budgets pass; real-phone check; flag on and promoted |

### Schedule to 2 January

| Day | Code | Hendrik |
|---|---|---|
| Sat 26 to Mon 28 Dec | Steps 1 to 3 | Start reviewing sessions; supply the hero photo if wanted |
| Tue 29 to Wed 30 Dec | Steps 4 and 5 | Review continues; try the preview on a phone |
| Thu 31 Dec | Steps 6 and 7 | **All reviews and ESV checks done**, so the PDFs are made from final text |
| Fri 1 Jan | Fixes only | Real-phone checks, set `STUDIES_ENABLED=1`, promote |

The release depends on the review: all 17 sessions checked by 31 December. A correction after that means editing the file and rebuilding the PDFs.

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

Still open (the assumption applies until answered):

| Question | Assumed |
|---|---|
| Should the quotes stay ESV if the ESV reader is off? | Yes; the reader falls back to the BSB |
