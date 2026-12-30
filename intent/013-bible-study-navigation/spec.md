# Spec: Bible study navigation
Source: intent.md   Status: approved   Skills applied: [none]

Mockups: [resume.html](../../docs/design/013-bible-study-navigation/resume.html)

## Words used here
- **Place:** the one session, section and Look Closer question a reader last reached in a study.
- **In progress:** the session named by the place. A finished session is never in progress.

## Requirements
Saving the place
- R1: In the step view, showing a step (after "Paddle out") saves the session, step and Look Closer question.
- R2: In the one-page view, scrolling a section to the top of the screen saves the session and section. Above the first section nothing is saved.
- R3: Opening a session's intro saves nothing.
- R4: Each study keeps one place. Reaching a step or section of another unfinished session replaces it.
- R5: A finished session is never saved as the place. Marking the session in progress as done removes the place.

List of studies
- R6: A study with a place, or with some but not all sessions done, shows "In progress" on its card and its button says "Continue study". It opens the study outline.
- R7: Any other study says "Open the study", as now.

Study outline
- R8: The session in progress is highlighted and labelled "In progress". No other session shows "Up next" or "Start here".
- R9: Selecting it opens the saved step and question in the step view, or the saved section in the one-page view.
- R10: With no session in progress, the outline is as now.
- R11: A session that has not been started opens at its intro with "Paddle out".

Session page
- R12: In the step view, the intro of the session in progress (reached by "Close") highlights the saved step in the list of steps, labels it "In progress" and makes it a link to that step. In place of "Paddle out" it offers "Start again", which opens the first step, and "Continue: <step name>", side by side.
- R13: In the one-page view, the saved section is marked "You are here", with a thicker accent border, a stronger header band and a filled number. The mark shows where the reader left off and does not move while reading.
- R14: Both views share the place. A step and a section with the same name are the same place; Go Deeper is shown under Pray in the step view.

General
- R15: The place holds only the session number, section name and question number. No answer text.
- R16: A saved value that does not match the study's sessions and sections is ignored.
- R17: Without JavaScript no place is saved, and the pages work as they do now.
- R18: The privacy page and `docs/privacy.md` describe what is stored.
- R19: Every changed screen works at 375px, 768px and desktop, in light and dark, and meets WCAG 2.2 AA. Labels are text, not colour alone.

## Design
- **Storage:** one first-party cookie per study, `study-place-<study>`, value `<session>.<section>.<question>`, lasting a year, like the done ticks (ADR 0015). The browser writes it, so no request is made to save. The server reads it to draw labels and links, so nothing flickers.
- **Why not `localStorage`:** the server cannot read it, so labels and links would change after the page appears.
- **Parsing:** a pure function beside `parseProgress` checks the value against the study (R16).
- **Writing:** one small client component on the session page. Step view: writes when the step shown changes. One page: writes the section at the existing reading line used by the view switch.
- **Links:** the outline builds `?step=...&q=...` or `#section` from the place and the `study-view` cookie.
- **Finishing:** the existing "mark done" action removes the cookie if it names that session.
- **No** API, database, dependency or content change.

## How each constraint is met
| Constraint | Met by |
|---|---|
| Saved on the device, no account | First-party cookie, R15 |
| Answers never sent | R15; the existing request check in the browser tests |
| Stored items are listed | R18 |
| Works without JavaScript | R17 |
| Mobile first, both themes, WCAG 2.2 AA | R19; mockups drawn at 375px first |
| Design system, JavaScript budget, CSP | Existing tokens, study pages only, no inline script |

## Open questions from the intent
None.

## Areas of concern
- The place is on the device but, like the done ticks, is sent with page requests. The server does not store it (owner: Hendrik).
- R12 adds "Continue" to the intro, which the intent does not ask for. Without it, "Close" would leave only "Paddle out" (owner: Hendrik).
- Going back to the outline might show an old label if Next reuses a cached page. To be tested in a browser (owner: Claude).
- A short last section may never reach the reading line. To be tested (owner: Claude).
