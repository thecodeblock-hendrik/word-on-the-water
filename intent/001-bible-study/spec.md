# Spec: Bible study
Source: intent.md   Status: approved   Skills applied: [none]

## Requirements
- R1: All 17 sessions load from markdown and YAML; a broken file fails with a clear message.
- R2: A study list and a study home (five sets, Tide Chart) render; all study routes answer 404 with the flag off.
- R3: Every session is fully readable without JavaScript.
- R4: A stepper shows one step at a time, with the step in the URL and focus on the step heading.
- R5: Answers are saved in `localStorage`, survive a reload and appear in no request.
- R6: Done ticks and "Up next" come from a first-party cookie set by a Server Action.
- R7: The reader can delete and copy their answers.
- R8: Group guides download as PDF (A4 and US Letter), per session and whole study; a stale PDF fails the check.
- R9: Session pages and guides show the Crossway notice and esv.org link; quoted verses stay within ESV limits (checked by a script).
- R10: Menu link, landing card, sitemap and privacy text appear at release only.
- R11: A welcome shows on the first visit; finishing shows a completion screen (different after session 16); a reopened session shows a "Completed" banner, the saved answers and "Go through it again".
- R12: The reader can switch between Steps and One page and stays on the same section; the choice is kept in a cookie.
- R13: "Read It" opens the chapter in the Bible reader (ESV, or BSB when the ESV is off; the right verses for 14a and 14b), with a "Your study" way back.
- R14: Every study page meets WCAG 2.2 AA and works at 375px in both themes, respecting reduced motion.
- R15: "Add to Home Screen" advice appears on the session intro (iPhone and iPad in a browser, before any answer is saved), the study home and the completion screen. It tells iPhone users to add the site before they start, or, once answers are saved, that they stay in Safari and to use "Copy my answers" first. It never blocks starting a session, it is hidden in the installed app, and "Not now" hides it for 7 days.

## Design
See [plan.md](plan.md) sections 2 to 4 (routes, storage, fit with the app).

## How each constraint is met
| Constraint | Met by |
|---|---|
| No login, private answers | Device storage, progress cookie only (R5, R6) |
| ESV rules | R9 |
| JavaScript budget and CSP | Server-rendered pages, SVG ring, no inline styles |
| Hidden until ready | `STUDIES_ENABLED` (R2) |

## Open questions from the intent
None. The quotes stay ESV when the reader is off (decided 2026-12-28).

## Areas of concern
- Safari can delete `localStorage` after about seven days without a visit, so answers may be lost (owner: Hendrik, accepted 2026-12-26)
- ESV quotes and session reviews: done by Hendrik, reported 2026-12-28
