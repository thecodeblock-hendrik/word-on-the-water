# Spec: Bible study enhancements
Source: intent.md   Status: approved   Skills applied: [none]

Mockups, in `docs/design/011-bible-study-enhancements/`:
- [list-and-outline.html](../../docs/design/011-bible-study-enhancements/list-and-outline.html)
- [one-page.html](../../docs/design/011-bible-study-enhancements/one-page.html)
- [session-steps-and-bible.html](../../docs/design/011-bible-study-enhancements/session-steps-and-bible.html)

## Requirements
Footer
- R1: `/studies` and `/studies/<study>` show no footer logo, verse or link columns, at any width.
- R2: Both pages still show the ESV notice, the esv.org link, the copyright line and the privacy policy link (cookie settings shows on the video pages only, so it is not on these).
- R3: The footer on every other page is unchanged.

One-page view
- R4: Each section is its own card with a tinted header band, with space between cards, a step number, its name and its short description.
- R5: The section links sit in one row that scrolls sideways on a phone, without the page scrolling sideways.
- R6: Section order, ids, answer boxes, "Mark as done" and the switch between views work as before.

Bible button
- R7: The Steps / One page control has a Bible button, on the session intro, the step view and the one-page view.
- R7a: In the step view the control floats just above Back and Next (above Paddle out on the intro), as it does in one page.
- R7b: On a screen 500px high or less (landscape, or zoomed in) the control, Back and Next scroll with the page instead of floating.
- R8: It opens the session's passage in the Bible reader: the same address as "Read It".
- R9: In the reader, "Your study" (floating bar below 1024px, button in the chapter row from 1024px) returns to the same view and place: the step and question, or the section on screen in one page.
- R10: Answers typed before opening the Bible are still there on return.
- R11: The button is at least 44px, keyboard reachable with visible focus, and its accessible name says which passage it opens.
- R12: Without JavaScript the button still opens the passage. With the Bible reader off, there is no button.

Look
- R13: The study list, study outline, session intro and step view use the same card style: one card per study, per set, for the step list and for the step's content.
- R14: Each set shows how many of its sessions are done.
- R15: Every changed screen works at 375px, 768px and desktop, in light and dark, meets WCAG 2.2 AA and respects reduced motion.

## Design
- **Footer:** the two pages mark themselves so CSS hides only the footer's upper part. The legal block stays the one shared footer, so its text cannot drift. No change to session pages, which already have only the ESV notice.
- **Cards:** existing tokens only (`--surface`, `--line`, `--accent`), 20px corners as the study list card has now, 16px between cards. Server components, no new dependency.
- **Bible button:** a link inside the control, beside the two-button form, reusing the existing `BibleIcon` and the "Your study" return (`sessionStorage`). JavaScript only adds the remembering of the place.
- **Chosen 2026-12-29:** section style C (tinted header band); the Bible button is the icon with the word "Bible".

## How each constraint is met
| Constraint | Met by |
|---|---|
| Mobile first, both themes | R15; mockups drawn at 375px first |
| WCAG 2.2 AA | R11, R15, axe checks |
| Design system, JavaScript budget, CSP | Existing tokens, server components, no inline styles; study pages only |
| Answers stay on the device | R10, no change to storage |
| Works without JavaScript | R6, R12 |
| ESV notice and privacy link | R2 |
| Today | No API, database or content change |

## Open questions from the intent
None.

## Areas of concern
- The floating control takes about 60px of reading height on every step (owner: Hendrik, accepted 2026-12-29).
- Session pages show no privacy policy link today, and this work does not add one (owner: Hendrik).
- Existing tests may expect today's markup and will need updating with each change (owner: Claude).
