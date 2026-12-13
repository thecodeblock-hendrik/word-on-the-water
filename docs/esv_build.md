# ESV build plan

Add the English Standard Version (ESV) to the Bible reader, from Crossway's ESV API. This replaces the ESV parts of step B7 in [bible_feature.md](bible_feature.md) (section 4.3), where the two differ.

- **Status:** Steps 1 to 6 done and step 7 reviewed (2026-12-13); waiting for CI and the merge. The ESV stays off until the flag is set.
- **Terms read:** [api.esv.org](https://api.esv.org/) on 2026-12-13. Read them again before release.
- **How we work:** one step at a time. Write the test, see it fail for the right reason, write the code, see it pass, tick the box. Do not start the next step before "Done when" is true.
- **Who:** **H** = Hendrik only, **C** = Claude can do it.

## Rules that apply to every step

| # | Rule | How we keep it |
|---|---|---|
| E1 | **No AI system may access or process the ESV text** (Crossway's words: it "may not be used, accessed, or processed by any artificial intelligence (AI) system") | Claude and other AI agents never call the API with a real key and never read a real response. Fixtures use invented text. Only H looks at real ESV pages. Never paste ESV responses or screenshots into an AI chat |
| E2 | Never publish the key | Server-only module, never `NEXT_PUBLIC_`, never in the repo, logs, Sentry or a chat |
| E3 | At most 500 verses or half a book per page and per query | One chapter per query; six chapters are not shown (see Decisions) |
| E4 | Do not store more than 500 verses or half a book | No cache at all: `cache: "no-store"`. Nothing in the repo, database, Redis or CDN |
| E5 | 60 queries a minute, 1,000 an hour, 5,000 a day | No crawling of ESV pages, a Firewall limit per IP, fallback on 429 |
| E6 | Do not change the words. Headings, footnotes, cross-references and verse numbers may be left out | We only restructure the markup |
| E7 | "ESV" with each quotation, the copyright notice, and a link to www.esv.org on each page | Shown inside the reader, which has no footer |
| E8 | Non-commercial: no charges, donations, advertising or sponsorship | Any such change needs a Crossway license first |
| E9 | No Creative Commons license on the text, no translation of it, no download or bulk copy | None is built |

## Design

- The web server calls the API directly; the browser never does (bible_feature.md 4.2). No change to the FastAPI app.
- A new `apps/web/src/lib/esv/` turns the API's HTML into the existing `ChapterData` shape, so `selectVerses`, the reader and the pickers work unchanged. Only text is taken from the HTML and React escapes it, so no HTML is ever injected.
- The ESV is on only when `ESV_ENABLED=1` **and** `ESV_API_KEY` is set. Unset is the kill switch.
- The flag is read at run time on the server and handed to the client components. It is not a `NEXT_PUBLIC_` variable: that is fixed at build time, and the two e2e servers share one build.

### Decisions

| Question | Choice | Why |
|---|---|---|
| Cache | None | Simplest way to meet E4; serverless instances cannot share a count of what is cached. Revisit only if E5 is being hit |
| Rate counters in Redis (bible_feature.md 4.3) | Not built | Without a cache they protect little, and the web project has no Redis. A Firewall rule and the fallback cover it |
| HTML sanitiser (bible_feature.md 4.3) | Not needed | We never render the HTML, only extracted text |
| Obadiah, Philemon, 2 John, 3 John, Jude, Haggai 2 | Link to esv.org instead of the text | Each is more than half its book. The per-query limit excepts one and two chapter books; the page and storage limits do not say so. Change this if Crossway says it is allowed |
| Search engines and crawlers | ESV pages are `noindex` and disallowed in `robots.txt` | E1 and E5 |

## Step 0. Before any code

- [x] **H** The key is in the root `.env` as `ESV_API_KEY`.
- [x] **C** The API answers with this key (2026-12-13: one request, status 200; only the status and field names were printed).
- [x] **H** Decided on 2026-12-13: the AI condition is not a concern, because no AI runs on the Bible text; the devotionals' existing ESV quotations are in order for how we use them.
- [x] **H** Confirmed on 2026-12-13: the Crossway application describes this site, and the site meets the conditions (non-commercial, statement of faith).
- [x] **H** Optional question to Crossway: not asked, we continue as is. The six books and chapters above link to esv.org, and the one key is used locally and in Production only, never in Preview.

**Done when:** the key is in `.env`, `git status` does not show it, and the application is confirmed.

## Step 1. Configuration and switch (C)

- [x] Add `ESV_ENABLED`, `ESV_API_KEY` and `ESV_API_URL` (default `https://api.esv.org/v3/passage/html/`, overridden only by tests) to `.env.example`, names only.
- [x] `lib/esv/config.ts`: `server-only`, returns the settings or `null` when off.
- [x] The version list takes the flag: the ESV is `enabled` only when it is on. Its description no longer says "waiting for approval" when enabled.
- [x] Hand the version list from the server page to `VersionSwitcher`, the picker parts, `RememberVersion` and `chooseVersion`.

Tests (`esv-config.test.ts`, `bible-versions.test.ts`):
- [x] Off with no flag, with no key, and with a blank key; on only with both.
- [x] Off: the ESV shows "Coming soon", `/bible/esv/john/3` is 404, an `esv` cookie falls back to BSB (the existing tests stay green).
- [x] On: the ESV can be chosen and is remembered.

**Done when:** `make lint typecheck test` passes and the site looks the same as before with the flag off.

## Step 2. Learn the real markup (C writes, H runs)

The API docs show only a one-verse example, so the class names for poetry, headings and the divine name are not yet confirmed.

- [x] **C** `pnpm check:esv`: fetches a fixed list (John 3, Psalm 3, Psalm 23, Psalm 119, Matthew 17, Romans 16, Song of Solomon 2, Genesis 1) and prints **structure only**: element paths with tag and class names and counts, id shapes, verse numbers, non-ASCII character codes, and after step 3, parsed verse counts and unknown markup. It never prints or saves text.
- [x] **C** A test proves the output holds no text: run it on an invented response and assert that none of its words appear.
- [x] **C** Waits between requests, so the run stays far under 60 a minute.
- [x] **H** Run it in your own terminal, check the output holds no verse text, and share that summary.

Request parameters:

| Parameter | Value |
|---|---|
| `q` | Verse ids, for example `43003001-43003036` (`BBCCCVVV`), so a one-chapter book is never read as a verse number |
| `include-headings`, `include-subheadings`, `include-verse-numbers` | `true` |
| `include-footnotes`, `include-crossrefs`, `include-passage-references`, `include-audio-link`, `include-short-copyright` | `false` (the reader shows "ESV" itself) |
| `include-css-link`, `inline-styles` | `false` |

**Done when:** we have the list of tags and classes the parser must handle.

### What the markup holds (run of 2026-12-13)

| Markup | Meaning for the parser |
|---|---|
| `p`, `p.starts-chapter` | Paragraph |
| `p.block-indent` with `span.line`, `span.indent.line`, `br` | Poetry, two indent levels; `br` only separates lines |
| `span.begin-line-group`, `span.end-line-group` | Stanza edges, no text |
| `h3` | Section heading |
| `h4.psalm-title` | Psalm title |
| `h4.psalm-acrostic-title`, `h4.speaker` | Label |
| `b.chapter-num`, `b.verse-num`, `b.inline.verse-num` (`id="v19023001-1"`) | Verse number: take it from the id and drop the element's text |
| `span.woc`, `b.verse-num.woc` | Words of Jesus: kept as plain text, as for BSB and WEB |
| `span.selah` | Kept as part of its line |
| `span.divine-name` | Only seen inside a heading |

- An `h4` inside a poetry paragraph ends that paragraph in HTML, so some lines, `br`s and line groups arrive **outside any `p`** (Song of Solomon 2). The parser must treat them as poetry.
- Line ids look like `p19023001_01-1`. A line with no verse number continues the verse before it.
- Skipped verses seen as expected: Matthew 17:21, Romans 16:24.
- The divine name is plain "LORD" in verse text (confirmed in step 3); `span.divine-name` only appears in headings.

## Step 3. Parser (C)

- [x] In `apps/web`, add the HTML parser: `pnpm add parse5` (added in step 2, which needs it).
- [x] `lib/esv/parse.ts`: HTML string to `ChapterData`, using only the list from step 2.
- [x] Unknown markup: keep its text, never drop words, and report the class name to the check script.
- [x] Keep the divine name distinct: `PassageText` shows it in small capitals, as `InlineMarkdown` does.

Tests (`esv-parse.test.ts`, invented text only):
- [x] Verse numbers from the verse ids, including verse 1 shown as a chapter number.
- [x] Paragraphs, poetry and its indent levels, headings, Psalm titles, acrostic letters, speaker labels.
- [x] A verse split across blocks keeps one number.
- [x] A skipped verse number (as in Matthew 17:21) stays skipped.
- [x] Unknown tags keep their text; `script`, `style` and comments give none.
- [x] A verse from another chapter, or no verses at all, throws.

**Done when:** tests pass and **H**'s second `pnpm check:esv` run reports no unknown markup and sensible verse counts.

Confirmed on 2026-12-13: all eight chapters parsed with the expected verse counts and no unknown markup.

## Step 4. API source (C)

- [x] `lib/esv/source.ts` implements `BibleSource.getChapter`: book number and last verse from our tables, header `Authorization: Token <key>`, `cache: "no-store"`, 5 second timeout, wrapped in React `cache` so one request asks once.
- [x] Any failure (non-200, timeout, bad JSON, parse error) gives an `unavailable` result from `getPassage`. Log the status and reference only: never the key, the body or the text. No automatic retry.
- [x] The six chapters give a `restricted` result and make no request.

Tests (`esv-source.test.ts`, stubbed `fetch`):
- [x] URL, parameters, header and `no-store`.
- [x] 401, 429, 500, timeout, invalid JSON and empty `passages` each give `unavailable`.
- [x] Logs hold no key and no response text.
- [x] `restricted` for all six, and `fetch` is not called. The list matches what `counts.json` says is over half a book.

**Done when:** tests pass without any network access.

## Step 5. Reader (C)

- [x] ESV pages show "(ESV)" with the passage, the full notice with the usage-limit line, and a 44px link to www.esv.org (`ESV_NOTICE`, `ESV_LIMITS`, `ESV_URL`).
- [x] `unavailable` and `restricted` show a short message and a link, for example `https://www.esv.org/John+3/`, with the version switcher and Previous and Next still working.
- [x] ESV pages set `robots: noindex`; `robots.ts` disallows `/bible/esv/`.
- [x] Verse counts: the picker uses BSB counts for the ESV. **H** checks on esv.org where the ESV differs (checked on 2026-12-13: 3 John has 15 verses, added; Revelation 12 has 17, the same as the BSB) and **C** adds only those numbers.
- [x] The privacy policy, `docs/privacy.md` and `docs/threat-model.md` say: our server asks Crossway for the chapter, no visitor data is sent; the key and the upstream HTML are the new risks.

Tests:
- [x] Unit: notice, link and "ESV" present for the ESV and absent for BSB and WEB; both fallback states; metadata has `noindex` for the ESV only.
- [x] Unit: `robots.ts`, privacy content.

**Done when:** `make lint typecheck test` passes.

## Step 6. End to end (C)

- [x] `tests/e2e/stub-api.mts` answers as the ESV API with invented text: a normal chapter, and a chapter that returns 429. It counts requests by reference (never one shared "last request").
- [x] The second server (port 3102) gets `ESV_ENABLED=1`, a fake key and the stub URL. The main server keeps the ESV off.

`tests/e2e/esv.spec.ts`, all six projects:
- [x] Switch BSB to ESV and back, keeping the passage and verses.
- [x] Notice and link visible; no serious axe violations; no CSP errors; no horizontal overflow at 360px.
- [x] One page view makes exactly one request to the stub, also with Previous and Next on screen.
- [x] 429 shows the fallback; Obadiah shows the link and makes no request.
- [x] Response has `Cache-Control` with `no-store`; the page source and scripts hold no key.

**Done when:** `make e2e` and every CI check pass.

Run on 2026-12-13: the whole suite passed on five projects. Firefox does not launch on this Mac and the CI checks run on the pull request, so both are confirmed in step 7.

Found by these tests: Next prefetches Previous and Next by asking for their metadata alone, and our metadata fetched the chapter, so one view cost three requests. The ESV's title and addresses now come from the reference, with no fetch.

Found by CI's Firefox (2026-12-13): Firefox fetches a `rel="next"` page by itself (`sec-purpose: prefetch` in the trace), so ESV pages name no previous or next page in their metadata.

## Step 7. Review and merge (C, then H)

- [x] `/code-review` and `/security-review` on the branch; fix real findings.
- [x] Update `bible_feature.md`, `PLAN.md` (B7), `post_launch.md` and `CLAUDE.md`.
- [x] Pull request from `esv_build`. No key and no real ESV text in the diff (`gitleaks` green).
- [ ] **H** Merge. The flag is unset in Vercel, so production does not change.

## Step 8. Release (H)

- [ ] Any answer from Crossway is reflected in the code.
- [ ] Local test with the real key: the Step 2 chapters read correctly against esv.org (headings, poetry, verse numbers, divine name, no missing words). Do this yourself (E1).
- [ ] Add `ESV_API_KEY` as a **Sensitive** variable on `wotw-web`, Production only. Then `ESV_ENABLED=1`.
- [ ] Vercel Firewall: rate limit `/bible/esv/*` per IP (Log first, then 429, as for sign-up). Turn on the AI bot blocking rules for this path if the plan offers them.
- [x] Set `PRIVACY_UPDATED` (2026-12-13) in `apps/web/src/content/privacy.ts` to the release date: the policy gains its ESV line when the flag goes on.
- [ ] Promote the deployment.
- [ ] Smoke test on a real phone: John 3, Psalm 23, a verse range, a one-chapter book, the switcher.
- [ ] After one week: check the logs for 429 and `unavailable`, and clear the Firewall Log-only settings.

**Rollback:** remove `ESV_ENABLED` and redeploy, or use Instant Rollback.

## Not in this build

ESV search, audio, side-by-side versions (ask Crossway first), ESV in the chat or weekly email, offline use.
