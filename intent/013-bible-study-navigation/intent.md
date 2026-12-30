# Intent: Bible study navigation
Author: Hendrik Oosthuizen   Date: 2026-12-30   Status: accepted

## Problem
A reader who leaves the Bible study cannot pick up where they stopped.

- Only finished sessions are saved. The step or section a reader reached in an unfinished session is not.
- Opening a session from the study outline shows its intro, so the reader has to start again at "Paddle out".
- The list of studies always says "Open the study", even after the reader has started.
- The study outline marks the first unfinished session "Up next" or "Start here", not the one the reader is in the middle of.
- The one-page view keeps no place at all.

## Proposed outcome
A reader can leave a study at any point, come back later on the same device, and carry on from there.

1. When a study has been started, the list of studies shows it as in progress and its button says "Continue study" instead of "Open the study".
2. In the step view, the session and step reached are saved (including the Look Closer question). "Continue study" opens the study outline, where that session is marked.
3. In the one-page view, the section the reader has reached is saved too, and the page shows where they are.
4. On the study outline, the session the reader was last in, if unfinished, is labelled "In progress". Selecting it opens the saved step or section.
5. A session that has not been started still opens at its intro with "Paddle out".

## Affected users and systems
Individual readers and group leaders on desktop, mobile web and the installed app (PWA). `apps/web` only: the list of studies, the study outline and the session page. No API or database change.

## Constraints
- Progress is saved on the reader's device only. No account and no sync ([ADR 0015](../../docs/adr/0015-bible-study-on-device.md)).
- Saving a place must not send study answers anywhere.
- Anything new that is stored is listed in the privacy page and `docs/privacy.md`.
- Steps and One page keep working without JavaScript. Saving the place on a scrolled page may need JavaScript.
- Mobile first: 375px first, then tablet and desktop. Light and dark themes.
- WCAG 2.2 AA: labels are text, not colour alone.
- Follow the existing design system, landing page JavaScript budget and nonce CSP.

## Out of scope
- Accounts, sign-in and progress shared between devices or between Safari and the installed app on iPhone.
- Changes to study text, questions or how answers are saved.
- The printed and PDF group guides.
- The Bible reader.

## Open questions
None. Decided 2026-12-30:

1. The one-page view opens at the saved section and marks it "You are here".
2. Steps and One page share one saved place.
3. Only the last unfinished session visited is in progress.
4. A session is started at "Paddle out" in the step view, or on reaching the first section on one page. Opening the intro does not count.
5. "Close" leads to the intro, where the session can be started again.

## Source
Request from Hendrik Oosthuizen, 2026-12-30. Earlier features: [001-bible-study](../001-bible-study/intent.md), [011-bible-study-enhancements](../011-bible-study-enhancements/intent.md).
