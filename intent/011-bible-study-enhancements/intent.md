# Intent: Bible study enhancements
Author: Hendrik Oosthuizen   Date: 2026-12-29   Status: accepted

## Problem
The Bible study works, but it is harder to read and move around in than it should be, on phones, tablets and desktops.

- The top part of the site footer (logo, verse and the Read, About and Follow links) shows on the list of studies (`/studies`) and on the study outline (`/studies/<study>`), where it distracts from the study.
- The one-page view reads as one long document. Sections do not look separate from each other.
- A reader inside a session cannot get to the Bible to look something up. The only way is the "Read" link in the Read It section.
- The study screens in general look plain, and sections do not stand out.

## Proposed outcome
On every screen size, a reader can see where each part of a study starts and ends, open the Bible from anywhere in a session, and get back to where they were.

1. On the list of studies, the footer's logo, verse and link columns are gone. The legal text stays (ESV notice, esv.org, copyright and privacy policy link).
2. The same on the study outline.
3. The one-page view shows each section as a visually separate block. The way it works does not change.
4. In the one-page view, the floating Steps / One page control also has a Bible icon that opens the session's passage.
5. In the step view, the Steps / One page control has the same Bible icon.
6. After opening the Bible from either view, the reader sees the reader's existing floating bar (previous chapter, Your study, next chapter), which takes them back to the study page and view they came from. On desktop, the existing "Your study" button in the reader's chapter row is enough.
7. The study screens have a more modern look, with sections that stand out.

## Affected users and systems
Individual readers and group leaders, in a browser or the installed app (PWA). `apps/web` only: the study pages and components, and the Bible reader's floating bar. No API or database change.

## Constraints
- Mobile first: 375px first, then tablet and desktop. Light and dark themes.
- WCAG 2.2 AA: contrast, keyboard use, visible focus, a spoken name for the Bible icon, touch targets of at least 44px (the site's current size), reduced motion respected.
- Follow the existing design system (CLAUDE.md section 5), landing page JavaScript budget and nonce CSP.
- Answers stay on the device, and are not lost by going to the Bible and back.
- Steps and One page keep working without JavaScript, as they do now.
- ESV limits and notice still apply. The legal text at the foot of the two study screens stays, including the privacy policy link.
- Delivered today, 2026-12-29, ahead of the study release on 2 January 2027.
- Mockups are reviewed and approved in the spec stage, before any code.

## Out of scope
- New studies, or changes to study text and questions.
- Changes to how the step and one-page views work, or to progress and saved answers.
- Accounts, sync, crew mode, audio, reminders.
- Footer changes on pages outside the Bible study.
- The printed and PDF group guides.

## Open questions
None. Decided 2026-12-29: the Bible screen uses the reader's existing bar, not the Steps / One page control.

## Source
Request from Hendrik Oosthuizen, 2026-12-29. Earlier feature: [001-bible-study](../001-bible-study/intent.md).
