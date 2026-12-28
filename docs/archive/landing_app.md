# New landing page: design 13b

Plan written 27 December 2026. Built and merged the same day (#220, the reel in #221). Tick each box as it is done.

**The design:** option 13b, "Verse moved up", in [option-13b.html](../design/landing-page/follow/option-13b.html)
(chosen 27 December; it is option 13 with the verse moved up on phones). Where this plan and the
mockup disagree, this plan wins: the mockup has shortcuts (a stand-in menu and bottom bar, a short
scripture notice, inline styles).

| Screen | Hero design |
|---|---|
| Phones (below 768px) | 8, "Riding Saturday": navy, Mark 4:41 under the headline, the surfboard riding the swell below |
| Tablet and desktop (768px and up) | 7, "Poster and tide": orange, large verse, big surfboard beside it |

Both are headed "One a week. At dawn." The rest of the page is the same on every screen.

**Instagram:** <https://www.instagram.com/word.onthewater/>

## 1. What changes

The page from top to bottom:

1. Header with **Follow**
2. Hero (the two layouts above)
3. About: "Faith that holds when the sets roll in"
4. "Saturday's surf report": the chosen week's devotional over the season's swell
5. "Watch this week's reel"
6. In planning and Advent videos
7. Start here
8. Beliefs and the writer
9. "Prefer it by email?"
10. Footer

| Part of the page | Today | New |
|---|---|---|
| Header button | Subscribe / Get the devotional | **Follow**, with the Instagram icon |
| Hero | Navy, verse and logo | "One a week. At dawn." in two layouts, above |
| Hero button | Get the weekly devotional | **One devotional. Every Saturday at dawn.**, goes to What's coming |
| About, Start here, beliefs, writer | Current styles | Same words, bolder headings and new cards |
| What's coming | Series card and preview | Saturday's surf report, with the season's swell to move between weeks (step 8) |
| Reel | None | **Watch this week's reel**, above the In planning card |
| Email band | "One devotional. Every Saturday at dawn." | "Prefer it by email?" (landing page only) |
| Footer | Email | Instagram and Email |

**Unchanged:** colours and fonts, the real phone menu and bottom bar, the theme toggle, the Add to
Home Screen banner, the sign-up form, the full ESV notice and every other page's content.

## 2. Decisions

These are the defaults this plan builds. Change any before the step that uses it.

- **The Follow button shows on every page**, because the header is shared.
- **No flag.** Each step leaves a working page, and nothing is live until you promote in Vercel.
- **Instagram is a plain link.** No embed, so no extra scripts, cookies or privacy change.
- **The reel link** is an optional `reel:` line in each devotional's header. Without it, the section
  links to the profile.
- **The quiver follows the series.** It draws as many boards as the series has weeks, with full
  titles. Published weeks are links.
- **The chart is decoration.** It is a fixed SVG with no JavaScript; it does not track today.
- **The headline stays "One a week. At dawn."** Mark 4:41 is set large in italic (decided
  27 December).
- **On phones the verse sits under the headline** (decided 27 December), then the buttons, then the
  introduction, so the punchline stays on the first screen. There is no orange band.

## 3. Rules for every step

- [ ] All work is on the `follow` branch: one commit after each step.
- [ ] Push and open one pull request only when the whole feature is finished (after step 7).
- [ ] Tests first: write them, see them fail for the right reason, then build.
- [ ] Mobile first: check at 375px, then tablet and desktop, in light and dark.
- [ ] No `style="..."` attributes: the Content-Security-Policy blocks them. Use classes.
- [ ] Landing page JavaScript stays under the budget (see step 1 for what is spare). Server components only.
- [ ] `make lint typecheck test` passes, then the affected e2e specs.
- [ ] Merge only when every check is green and you have agreed.

## 4. Steps

### Step 0: Agree and keep the reference

- [x] You approve this plan and the decisions in section 2.
- [x] Commit this plan and the mockup (`option-13b.html`, `fonts/`, `assets/`).
- [ ] Delete the mockups you no longer want (options 1 to 12, and the two earlier pages).

### Step 1: Follow on Instagram

- [x] Add the Instagram address once, in `src/lib/site.ts`.
- [x] Tests: the header button links to Instagram, opens in a new tab, and is named "Follow on
      Instagram". Update `header`, `subscribe-cta` and `layout-components` unit tests, and the
      `csp`, `shell`, `signup` and `bible-nav` e2e specs, which find the button by `/#subscribe`.
- [x] Replace `SubscribeCta` with `FollowCta` (show it on `/thank-you` too).
- [x] Add Instagram to `footer.social` in `src/content/landing.ts`.
- [x] Check the header at 320, 375, 390, 1024 and 1280px: logo, "Word on the Water" to its right,
      Follow and the menu button all at full size. Below 375px, Follow shows the icon only.

Done 27 December. The landing page went 24 bytes over its JavaScript budget: without the old
client-side button, the bundler copied the button styles into two script files. The error screen now
writes its button out itself, which leaves the page at 168,672 bytes of 168,960 (288 spare). Watch
this in step 2.

### Step 2: Colours and buttons

- [x] Add an `--on-accent` token to `tokens.css`: `#1d1e2e` (light), `#06151c` (dark). The usual
      navy on orange is too faint for small text.
- [x] Add the pill button and the large punchline button (two lines, round arrow) to the button
      styles.
- [x] Test the button classes, and check contrast in both themes with axe.

Done 27 December. The styles are in `src/components/ui/pill.ts`, used by server components only
(the landing page is 168,696 bytes, 264 spare). The Follow button uses the pill. The large punchline
button is not on a page yet: its colours pass the contrast unit tests, and axe checks it in step 3.

### Step 3: The hero

- [x] Tests: the headline "One a week. At dawn." (once), the punchline button linking to `#coming`,
      Start here, the verse with "(ESV)", and the lede. Update `hero.test.tsx` and `hero.spec.ts`.
- [x] Put the new words in `hero` in `src/content/landing.ts`; keep the hidden "Word on the Water" `h1`.
- [x] One hero in the page, changed by CSS at `md` (768px), not two copies: screen readers and
      search engines should meet each line once.
- [x] Build `tide-chart.tsx`: the SVG swell, the sun, Sunday to Saturday, "Saturday dawn, new
      devotional", with one text description for screen readers.
- [x] The line draws once on load, and not with reduced motion.
- [x] Phones: navy, then headline, verse, buttons, lede, then the swell with a small surfboard
      riding Saturday.
- [x] The punchline button keeps two lines down to 320px (less padding below 390px).
- [x] Tablet and desktop: orange, then headline, buttons, verse, lede, with the big surfboard beside
      them and the swell below.
- [x] Surfboard art through the hashed content route (dawn and night versions), a small image for
      phones.
- [x] On a 375 x 667 phone, the punchline button is visible above the bottom bar without scrolling.
- [x] The big surfboard sits at the right edge and never covers words, from 768px to 1920px, also
      before the web fonts have loaded.
- [x] Screenshot at 375, 768, 1024 and 1280px, both themes, and compare with the mockup. The bottom
      bar shows up to 1023px, so check nothing important sits under it on a tablet.

Done 27 December, in `hero.tsx` and `tide-chart.tsx`. The old eyebrow line and large logo are gone,
as in the design. The board art is the current series' art, so it shows Advent until 2 January.
Checked in five browsers (Firefox runs in CI); real phones are checked in step 8.

### Step 4: The quiver and the devotional

- [x] Tests: one board per week in the series outline; the current week painted; published weeks are
      links; later weeks show their date and are not links. Cover a 5 week and a 6 week series.
- [x] Build `quiver.tsx` under the heading "This season's quiver" with the series description,
      using the logic in `src/lib/devotionals/series-view.ts`.
- [x] On phones the row swipes; every board can be reached with the keyboard.
- [x] Turn the devotional preview into one card: title, date, excerpt, passage, read time,
      conditions and "Read the full devotional". Keep "See all series".
- [x] Remove `weekly-card.tsx` once nothing uses it. Update `coming.test.tsx` and `coming.spec.ts`.

Done 27 December, in `quiver.tsx` and `coming.tsx`. The old eyebrow, intro line, weekly card and
report panel are gone; "Read it before the paddle out" is now "This season's quiver". The quiver
follows the latest devotional, so it shows Advent until 2 January.

### Step 5: This week's reel

- [x] Tests: `reel:` accepts only `https://www.instagram.com/` addresses; the section uses it, and
      falls back to the profile without it.
- [x] Add `reel` to `src/lib/devotionals/schema.ts`, and to `docs/devotional_format.md`.
- [x] Build `reel.tsx`: a dark rounded panel with the series art as a tall cover, the devotional
      title, one line from the devotional and "Watch on Instagram". Cover above the words on phones,
      beside them from `md`.
- [x] Place it above the In planning and videos cards.

Done 27 December, in `reel.tsx`. The line quoted is the devotional's first pull quote, or its
summary if it has none. No devotional has a `reel:` line yet, so the panel links to the profile.

### Step 6: The rest of the page

- [x] About: large heading, the three audiences with rules above them.
- [x] Start here: four cards with large numbers.
- [x] Beliefs and writer: large heading and rounded photo.
- [x] Email band: "Prefer it by email?" on the landing page only; devotional pages keep their heading.
- [x] Footer: check the full ESV notice and the www.esv.org link are still there.
- [x] Update each section's tests where structure changed.

Done 27 December. The small labels above the headings are gone, as in the design, and "New to
faith?" now opens the Start here introduction. The email band keeps its dark background and form;
only its heading changed. The footer was not touched. A timing race in one bottom bar test was
fixed on the way (the bar was still sliding over Undo when the test looked).

### Step 7: Check everything

- [ ] All six browser projects pass, with no serious or critical axe findings.
- [x] No sideways scrolling at 320px; landscape phone checked.
- [x] Without JavaScript: the hero, the buttons and the links still work.
- [x] Lighthouse: LCP under 2.0 s, CLS under 0.05, scores as in `CLAUDE.md` section 5.
- [x] Videos, chat and Bible flags off: no gaps or dead links.
- [x] Update `CLAUDE.md` (sections 1, 5 and 9).

Done 27 December, except Firefox, which does not launch on this Mac: CI runs it once the branch is
pushed. The other five projects pass. Lighthouse (median, landing and devotional): performance 99,
accessibility and SEO 100, LCP about 1.75 s, CLS 0. Best practices is 96 locally, only because the
two Vercel analytics scripts do not exist outside Vercel.

### Step 8: Saturday's surf report

Chosen 27 December: option Ob (option O with D's swell graph) in [devotional_completed.html](../design/devotional/devotional_completed.html), now
part of [option-13b.html](../design/landing-page/follow/option-13b.html). It replaces the quiver (step 4) and
the devotional card under it, so the week and its devotional sit together. The sticker board (F) was
tried first and dropped, because the board felt separate from the devotional.

- The report for one Saturday: week and date, surf conditions in large type with a wave, title, one
  line, passage, read time and "Read week N".
- Below it, the season's swell: one wave a week with its date and number. A published week's wave
  can be chosen; later weeks are dashed outlines. The waves are shorter on phones.
- Radio buttons and CSS only, no JavaScript. All reports share one cell, so the card keeps one height
  and the switcher does not move.
- A finished series says when the next one starts. A series can have up to 13 weeks (a test checks).
- The wave heights are decoration; they measure nothing.

- [x] Update the design and this plan.
- [x] Build it (tests first) and remove the quiver.
- [x] Check phone, tablet and desktop, light and dark, keyboard, no JavaScript and budgets.

Done 27 December, in `surf-report.tsx`, `season.ts` and `swell.ts`. It was built first with option O's line graph, then changed to Ob. The five browsers that run on
this Mac pass; CI runs Firefox. On the smallest phones the chosen week's title is about 300px above
the graph, so a tap made in the middle of the screen changes text above the view.

### Step 9: The reel on the site

Added 27 December, on the `insta_reel` branch ([ADR 0014](../adr/0014-weekly-reels.md)). The reel plays
in "Watch this week's reel" from Vercel Blob; "Watch on Instagram" appears once `reel:` is added.

- [x] `reelVideo:` and `reelWords:` in the devotional header, the player and the security rule.
- [x] Create a public Blob store named `reels` (Vercel, `wotw-web`, Storage).
- [x] Shrink each reel: `swift apps/web/scripts/compress-reel.swift <in.mp4> <out.mp4>` (Mac).
- [x] Upload it and add its address and words to the devotional (first one: "The Word Became Flesh", 27 December).
- [ ] Play it on the preview on a real iPhone and Android phone.

### Step 10: Go live

- [ ] Put the Instagram profile link and this week's reel in place.
- [ ] Check the preview on a real iPhone, an Android phone and a tablet.
- [ ] Promote the production build in Vercel.
- [ ] On wordonthewater.net, tap Follow, the punchline button and the reel.

## 5. Timing

The first Wind & Sea devotional is Saturday 2 January, the same day the Bible study is due
([plan.md](../../intent/001-bible-study/plan.md)). The branch is pushed only when the feature is complete,
so nothing from this plan can go live before steps 1 to 7 are all done.

## 6. Later, not part of this design

- [ ] A card for visitors inside Instagram's own browser, where the site cannot be added to the
      Home Screen (screen 3 of the `instagram.html` mockup).
- [ ] A short address such as `/latest` for the Instagram bio, opening the newest devotional.
