# Spec: Bible study
Source: intent.md   Status: draft   Skills applied: [none]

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

## Design
See [bible_study_plan.md](../../docs/bible_study_plan.md) sections 2 to 4 (routes, storage, fit with the app).

## How each constraint is met
| Constraint | Met by |
|---|---|
| No login, private answers | Device storage, progress cookie only (R5, R6) |
| ESV rules | R9 |
| JavaScript budget and CSP | Server-rendered pages, SVG ring, no inline styles |
| Hidden until ready | `STUDIES_ENABLED` (R2) |

## Open questions from the intent
ESV quotes with the reader off: assumed to stay.

## Areas of concern
- Safari can delete `localStorage` after about seven days without a visit, so answers may be lost (owner: Hendrik, accepted 2026-12-26)
- ESV quotes in the drafts are unverified; only a person may check them (owner: Hendrik)
- Theological review of flagged sessions (owner: Hendrik)
