# Post-launch list

Everything we decided on to do **after** the launch on Saturday 28 November 2026, in one place so you can action it. Tick a box when it is done and note the date. Launch-day work stays in [production_checklist.md](archive/production_checklist.md); step-by-step plans for the bigger features stay in [PLAN.md](PLAN.md) and the feature documents linked below.

Written 2026-11-21. "Who" says whose hands the step needs: **Hendrik** (dashboards, accounts, decisions) or **Claude** (code and documents).

---

## 1. First week after launch (time-boxed)

- [ ] **Alert when sign-ups stop reaching Kit** (Claude; do first, before launch if time allows). On 2026-11-21 every live sign-up failed for about an hour because Kit answered 401 to the Production API key, and nothing alerted us. Test first: (1) `KitClient` raises a `KitAuthError` on 401 and 403; (2) `drain_outbox` sends one Sentry message with the fixed text "Kit rejected the API key" as soon as a run sees one (no address, no count); (3) a Sentry alert rule "a new issue is created" for that title, emailed to Hendrik, tried once with a wrong key on a preview; (4) after any change to `KIT_API_KEY`, redeploy, promote and watch the first sign-up reach Kit (201 in the API logs). Optional: a heartbeat that fires if `kit_synced` has not been logged for 26 hours. Also record it in [runbooks/alerts.md](runbooks/alerts.md) (the row exists; update it when built) and threat model K10.
- [ ] **Daily Kit sync is working** (Hendrik, Claude reads the logs): `kit_synced` appears in the API logs every day, and people who confirmed are `active` in our table. If the first sign-ups reach 7 days still `pending` while Kit shows them active, stop and look: the retention job deletes pending rows after 7 days (production_checklist.md, Part J).
- [ ] **Firewall rules from Log to 429** (Hendrik), after about a day of real traffic: look at the Firewall traffic view for anything legitimate that was caught, then switch "Rate limit sign-up" and "Rate limit chat" to Too Many Requests (429), publish, and note the date ([runbooks/deploy.md](runbooks/deploy.md), "Firewall rules").
- [ ] **Speed Insights: real-user LCP and INP** (Hendrik, Claude reads): the live Lighthouse run on 2026-11-21 gave LCP 2.09 to 2.20 s against the 2.0 s budget (CI measured 1.62 s), from one connection. After a week of real traffic read Speed Insights; if LCP stays above 2.0 s on mobile, look at the hero image and the fonts first (production_checklist.md, Part I, Lighthouse).
- [ ] **The next devotionals appear by themselves** (Claude checks; 5 and 12 December done: the sitemap listed the first three on 13 December, the 19th and 26th still to see): `advent-02-the-long-wait` should be in `/sitemap.xml` and open without a redeploy on its publish day, and 404 before it. The same on 12 and 19 December.
- [ ] **Chat outcomes reviewed weekly for the first month** (Hendrik, Claude): the share of `no_answer` and `clarify` replies; add weak or missing questions to the knowledge base by pull request (`make kb`, `make kb-check`, [runbooks/chat.md](runbooks/chat.md)). Fixed and checked live on 2026-11-21 (PRs #168, #170, #171, #172): (1) the baptism gap: entry 8.5 got three "Also asked" lines and the search folds British and American spellings (honour and honor, baptise and baptize) and joins "baptism" with "baptised"; (2) a typed glossary word ("define lord", "what does covenant mean", a bare "messiah") gets its definition when the search is not confident, also straight after an answer, where a context boost used to turn it into a did-you-mean list; before this, 136 of 276 typed glossary questions got no answer; (3) entry 2.1 got "Who is my Saviour?", and "Lord" and "Saviour (Savior)" became glossary terms ("lord" is on the build's too-frequent list in `kb/build_kb.py`, so it is looked up when typed and is not a chip on 28 answers). Retrieval figures did not get worse (own questions 0.994, real world 60/62 first, every off-topic question still ends in no answer). Do not loosen the no-answer rule for "high score, low coverage": off-topic questions such as "how do I find a good plumber" score 20.8 and only the coverage check keeps them out. Each week, add the missed wordings to the right entry the same way, run `make kb` and `make kb-check`, add a case to `tests/test_chat_search.py` or `tests/test_chat_terms.py`, and remember that "related questions" lists are computed from each entry's text, so check that a paraphrase does not reshuffle them (one paraphrase moved two lists, two moved five).
- [ ] **Promote after every merge** (Hendrik): production auto-promotion is off, so each new production build of `wotw-api` and `wotw-web` is promoted by hand (production_checklist.md, Part D).

- [x] **Real-phone checks for the new bar** (Hendrik): [nav_new.md](archive/nav_new.md) step 13, all done and in order (reported by Hendrik on 28 November).
- [ ] **Retake the app screenshots** (Claude): the manifest screenshots in `apps/web/public/screenshots` were made before the new bar; run `pnpm make:screenshots` against a production build and look at them before committing.
- [ ] **Forced colours, header contrast** (Claude): with forced colours emulated, axe reports low contrast on the header's Subscribe button (on `/privacy` also the hero and footer). Not yet known whether real or the emulation.
- [ ] **Optional, quieter CSP reports** (Claude): opening the chat reports one refused `eval`, Zod's feature test, which it survives. Setting Zod to `jitless` should stop it.
- [ ] **Minor: the Bible link inside the reader** (Claude): choosing Bible from the menu while reading can leave no bottom bar until the chapter loads; so did the earlier bar.

## 2. Accepted risks that lapse or need a second look

- [x] **Accepted advisory** closed on 4 December: `minimatch` raised to 11.0.8, so `GHSA-g3hv-75wg-m249` was removed from `osv-scanner.toml`. Remove the overrides in `pnpm-workspace.yaml` once the dev tooling asks for fixed versions itself.
- [ ] **By 31 December: the `glob` advisory** (Claude): `GHSA-c6wh-w8c3-cv3g` is accepted in `osv-scanner.toml` (glob 7.2.3, dev-only, through `@lhci/cli`). OSV-Scanner has reported the entry as unused since at least 25 December (and `@lhci/cli` is now 0.18.0, #212), so it can be removed; a small change Claude can make on request.
- [ ] **Two weeks after launch: DMARC** (Hendrik): read the DMARC reports (they go to the two `rua` addresses in the record, at `dmarc.mailgun.org` and `ondmarc.com`) and confirm Kit's mail passes. The record is already `p=reject` with strict alignment, so the older plan to start at `p=none` and move to `p=quarantine` no longer applies: keep `p=reject` if Kit and the forwarded mail pass, and only relax it if real mail is being rejected.
- [ ] **Revisit the accepted risks** (Hendrik): delivery through Squarespace forwards (test mail landed in Gmail spam once, with SPF, DKIM and DMARC passing; a Gmail filter "never send to spam" for `hello@` and `prayer@` helps), and the Squarespace forwarding itself.
- [ ] **Playwright caret range** (Claude): 1.66.1 was merged on 2026-12-26 (#212) and passes on all six browser projects in CI, so the hold is over. Restore the caret range in `apps/web/package.json` and remove the Dependabot ignore for 1.65.x ([CLAUDE.md](../CLAUDE.md) section 14).
- [ ] **Landing page JavaScript budget** (Claude): about 330 bytes of headroom against the 165 KB ceiling (168,634 of 168,960 bytes on 2026-12-26). `radix-ui` is held at 1.8.4 because 1.9.1 added about 2.3 KB. Anything that adds client code to the landing page can break the `landing page JavaScript` e2e tests; look for savings or decide a new budget (ADR 0010) before the next such change.
- [ ] **Monthly: delete unconfirmed Kit subscribers** (Hendrik): in Kit, Subscribers, filter Unconfirmed, delete those older than 7 days. Kit's API has no delete ([privacy.md](privacy.md)).
- [ ] **Turnstile preview widget hostnames** (Hendrik, optional): check which hostnames the preview widget lists; a per-deployment preview address was refused with error 110200 on 2026-11-17 (production_checklist.md, Part F).

## 3. Operations and infrastructure

- [ ] **`migrate.yml`: production migrations by GitHub Action** (Claude builds, Hendrik sets up the Environment), **before Phase 2 adds tables**. It runs `alembic upgrade head` against production with the direct `app_migrator` URL after a manual approval (a GitHub Environment with you as required reviewer, the migrator password and direct Neon address as its secrets), before you promote the builds that need the change. Pin actions to commit SHAs, add a dry run against a preview database. Until then migrations run by hand ([runbooks/deploy.md](runbooks/deploy.md), "Migrations"): apply first, promote second.
- [ ] **A staging environment** (Hendrik, Claude). Simplest route: a long-lived `staging` git branch (a preview with the stable address `wotw-web-git-staging-thecodeblock.vercel.app`, a persistent Neon branch `preview/staging`, the existing preview wiring), with `CSP_REPORT_ONLY=1` as a Preview variable limited to that branch. A Vercel custom environment (one included per project on Pro, own variables and domain) is the alternative, but whether the Neon per-deployment branching carries over is not documented. Check the Turnstile preview widget accepts the stable branch hostname. Then do the two deferred Part D items: the CSP report-only run and a ZAP scan with the protection bypass header (the weekly `zap.yml` job already scans a production build).
- [ ] **A log drain** (Hendrik, Claude): Team Settings, Drains, Add Drain, production only, IP addresses hidden, to Better Stack (one vendor for logs and the uptime monitor; Pro required) or Axiom (one-click install). Vercel bills drains by volume (about $0.50 per GB on Pro; check the vendor's free tier). **First** update `docs/privacy.md` and `src/content/privacy.ts` (logs carry visitor IP addresses and user agents, so the vendor is a new processor), check its data processing agreement, and keep the retention wording true.
- [ ] **Uptime monitor** (Hendrik): Better Stack or UptimeRobot on `https://wordonthewater.net/api/health` ([runbooks/alerts.md](runbooks/alerts.md)); check each alert in the runbook has been seen to fire once.
- [ ] **Rehearsals** (Hendrik), if not done before launch: Instant Rollback, and a backup restore from the nightly dump and from Neon point-in-time recovery ([runbooks/restore-db.md](runbooks/restore-db.md)); the restore is repeated quarterly.
- [ ] **Move the crons to Vercel Schedules** (Claude): Vercel calls Cron Jobs a legacy feature (no removal date). A configuration change in `apps/api/vercel.json` (the three routes stay; remove the `crons` entries in the same change or each route runs twice), see [runbooks/deploy.md](runbooks/deploy.md), "Cron".
- [ ] **Web coverage reported in CI** (Claude): Vitest coverage as a CI step, a Phase 0 carry-over (PLAN.md 0.8).
- [ ] **Strict `Content-Type` check** on POST routes (Claude, PLAN.md 0.3).
- [ ] **Make `Lighthouse (mobile)` a required check** in branch protection (Hendrik: GitHub, Settings, Branches, the `main` rule, add `Lighthouse (mobile)`). Checked 2026-11-21: the 10 required checks do not include it. The manual passes and the real Android check are done (PLAN.md 1.8).

## 4. Kit and email

- [ ] **Returning unsubscribers: the manual procedure** (Hendrik). Kit cannot re-subscribe an unsubscribed person through the API (tested 2026-11-21, [ADR 0008](adr/0008-kit-subscriptions.md)), so someone who signs up again sees "check your inbox" and gets nothing; the success message now tells them to email `hello@`. When that mail arrives: (1) check in Kit that the address is `cancelled`; (2) reply and send them to a Kit form or landing page to sign up again, where double opt-in sends the confirmation (the real form "Word On The Water sign-up" has a hosted page, confirmed by Hendrik 2026-11-21: in Kit open the form, Embed, then the Share tab; copy it from there and keep it out of this public repository, and do not use the "(test)" form's link. Invisible reCAPTCHA is switched on for that form, so the page is protected from bots; it shows a small reCAPTCHA badge and sends the visitor's data to Google, which is acceptable for a link sent to individual readers. Our own sign-ups through the site are not affected: tested 2026-11-21, a site sign-up still reached Kit with 201 Created after reCAPTCHA was switched on); (3) if not, send Kit support the email as evidence of their interest and they process the resubscription by hand. Never delete and re-add the person: Kit calls that a consent violation. Revisit with a real fix only if the volume justifies it.
- [ ] **Kit webhook, only with a paid Kit plan** (Hendrik decides): the free plan has none (401 on `/v4/webhook_endpoints`, confirmed 2026-11-21, [ADR 0008](adr/0008-kit-subscriptions.md)). If Kit is upgraded: `make kit-webhook URL=https://wordonthewater.net/api/webhooks/kit`, add `KIT_WEBHOOK_SECRET` to `wotw-api` Production only (Sensitive), redeploy, promote, check an unsigned POST gives 401, and confirm a real delivery shows 200. The daily sync can stay as a safety net.
- [ ] **"Built with Kit" badge** (Hendrik): the free plan adds it below every email and it cannot be restyled; a paid plan removes it (production_checklist.md, Part K).
- [ ] **Consider another email provider** (Hendrik, ADR first): Brevo may offer webhooks and transactional mail on a free plan, which could replace both Kit's webhook gap and Postmark. Not verified: check its free-plan limits and webhook terms. Switching means rewriting the client, the broadcast command, the signature check and the DNS (DKIM, return path), so only as a planned project.
- [ ] **Postmark setup** (Claude, Hendrik), with the prayer and contact forms (section 5) and the prayer crew sign-in and invite emails (free tier first, upgrade when the monthly count nears the allowance): add `wordonthewater.net` in Postmark, DKIM and Return-Path records, merge Postmark into the one SPF record ([PLAN.md](PLAN.md) 1.4).
- [ ] **The weekly email, from the second week**: follow the four steps in [devotional_format.md](devotional_format.md) and [kit_email_devotional.md](kit_email_devotional.md); later the Phase 2 admin takes over (section 8).

## 5. Prayer request and contact forms (decided 2026-11-14: not part of the launch)

The prayer crew (accounts, crews, private sharing) is a separate, larger feature: [prayer_crew.md](prayer_crew.md), [prayer_crew_checklist.md](prayer_crew_checklist.md), [ADR 0012](adr/0012-prayer-crews.md). It needs Postmark (section 4) first. The public form below stays for visitors without a crew.

Detailed steps are in [PLAN.md](PLAN.md) 1.4 (prayer) and 1.5 (contact); the list below is the order to do them in.

- [ ] **Decide** (Hendrik): the prayer notification default, the full text emailed only if the requester ticks consent, otherwise "a new request is waiting".
- [ ] **Neon data processing agreement**: decide on the optional e-signature before prayer requests are stored ([privacy.md](privacy.md)).
- [ ] **Backend** (Claude, test first): `crypto.py` (AES-256-GCM envelope encryption, `key_id` per row, rotation), `POST /v1/prayer-requests` and `POST /v1/contact`, rate limits, Turnstile, honeypot, idempotency, `delete_after` (90 days, 12 months), no text in logs or Sentry (tested), the encryption key in the secret manager.
- [ ] **Web forms and page** (Claude): the sections, the "Prayer" menu and footer links back, `prayer@` named again on the page, the privacy policy sections in `src/content/privacy.ts`.
- [ ] **Postmark and variables** (section 4, Hendrik): `EMAIL_FROM`, `PRAYER_INBOX`, `CONTACT_INBOX`, `POSTMARK_SERVER_TOKEN` (Sensitive), `EMAIL_PROVIDER=postmark` on `wotw-api` Production.
- [ ] **Firewall rules** for the new Server Actions (Hendrik): their action names, as for sign-up and chat ([runbooks/deploy.md](runbooks/deploy.md)).
- [ ] **Smoke test on the real domain** (Hendrik): a prayer request reaches the prayer inbox, a contact message reaches `hello@`; forwarding may need the inbox pointed straight at the destination mailbox if it proves unreliable.
- [ ] **Threat model and privacy** updated (Claude).

## 6. Site content

- [ ] **Footer link to a full statement of faith** once a page or URL exists (optional, PLAN.md 1.6).
- [ ] **A point on the Holy Spirit or Jesus' return** in the statement of faith (optional, Hendrik writes the wording, PLAN.md 1.11).
- [ ] **A dedicated home page share image** (optional, Hendrik chooses, Claude swaps the file). Today the home link's WhatsApp and social card is the Advent lighthouse photo, cropped to 1200x630 with the site title on top (`apps/web/content/site/social/og-background.jpg`, built by `src/app/opengraph-image.tsx`). It is a separate copy of the photo, so changing the series art does not change it, and the live home page itself has no hero photo. After Advent the card will keep the lighthouse. Options: keep it as the permanent brand image (the plan for launch), or choose a dedicated picture (for example the surfing photo) and replace the file, then deploy, promote and re-test in WhatsApp with a changed address (previews are cached; Meta's Sharing Debugger can refresh the bare address). Do not make the home card follow the current series or devotional: a shared link would change under people.
- [x] **A series archive** (built 2026-12-26, #215): `/series` and `/series/<slug>` are the index of every series. A fuller devotional archive (search, by passage) stays Phase 2.3.
- [ ] **Series filters** (decided 2026-12-26, later): filter the series home by Gospels, Old Testament and so on once there are enough series to need them. Cover and list designs are in `docs/design/devotional/series_archive.html`.
- [ ] **Wind & Sea**: #214, #215 and #217 (weeks 1 and 2) are merged; promote before 2 January; write weeks 3 to 6 (23 and 30 January, 6 February are outlined in [devotionals_series_year_outline.md](devotionals_series_year_outline.md)); add an `emailBanner` for the series before its first Kit broadcast.
- [ ] **Weekly devotionals**: keep the weekly rhythm. The five Advent devotionals are published; Wind & Sea weeks 1 and 2 are written (2 and 9 January 2027). The plan for the whole year is in [devotionals_series_year_outline.md](devotionals_series_year_outline.md).

## 7. Bible reader (behind `BIBLE_ENABLED`, on in Production since 2026-11-16)

Plan and compliance checks: [bible_feature.md](archive/bible_feature.md).

- [ ] **After one week of the ESV** (released 2026-12-13): check the logs for 429 and `unavailable`, and clear the Firewall Log-only settings (step 8 of [esv_build.md](archive/esv_build.md)).
- [ ] **B8 compliance gate and the rest of B9** (Claude).
- [ ] **Later features, any order**: verse tap-to-select and a share-this-verse link, word search (local index for BSB and WEB), a type-it search box on the pickers, swipe between chapters, parallel view (check ESV limits with Crossway first), more public-domain versions (KJV, ASV, Darby) through the same importer, audio (ask Crossway first), red-letter words of Jesus, offline reading (the ESV part needs a Crossway licence).

## 8. Installable app, push messages and the next phases

- [ ] **Web Push for the weekly devotional** (planned after the PWA, decided 2026-11-16): design and steps W1 to W-last in [web_push.md](web_push.md) and [ADR 0011](adr/0011-web-push.md) (proposed; accepted when the W1 spike confirms the library). One notification a week, anonymous subscriptions, manual send for the first month. It shares one service worker with the offline decision.
- [ ] **Offline reading** (Phase 3, or with Web Push): a service worker serving recent devotionals and the last Bible chapters; a minimal offline fallback page.
- [ ] **Smaller PWA items** ([PWA_checklist.md](archive/PWA_checklist.md), section 10): iOS launch screens, a wide desktop screenshot, an "Install" button on Android. Repeat the desktop install and iPhone checks on the live domain.
- [ ] **Phase 2, devotionals and admin**: admin login (passkey or magic link plus a second factor), roles, the prayer request admin view with an audit log (for the public form only; crew requests have no admin view, ADR 0012; public accounts come earlier with the prayer crew), devotional authoring in a built-in admin, weekly email as Kit broadcasts from published devotionals, an RSS feed, search (PLAN.md Phase 2).
- [ ] **Decision gate at Phase 2: a native Flutter app** ([FLUTTER.md](FLUTTER.md), option B: keep the Next.js site and add a Flutter app for iOS and Android on the same API) (Hendrik).
- [ ] **Phase 3 and 4** (teaching series and audio, community) when wanted (PLAN.md).

## 9. Privacy and legal housekeeping

- [ ] **Print the Kit and Vercel data processing agreements to PDF** and keep them with the others ([privacy.md](privacy.md): kit.com/dpa and vercel.com/legal/dpa) (Hendrik).
- [ ] **Re-check Vercel's DPA now that the team is on Pro** (Hendrik): its text is written for Enterprise plans.
- [ ] **Decide whether the public privacy policy should name Google reCAPTCHA** (Hendrik, then Claude edits `src/content/privacy.ts` and the date in `PRIVACY_UPDATED`): it is used only on Kit's own hosted sign-up page that we send returning readers to, not on our site; `docs/privacy.md` already lists it. If you say yes, the policy gets one line next to the Kit and Cloudflare entries.
- [ ] **Review the privacy policy whenever data changes**: a log drain, the forms, a new email provider. Update `docs/privacy.md` and `src/content/privacy.ts` together and the date in `PRIVACY_UPDATED`.

## 10. Carried over from archived checklists (2026-12-28)

These were still unticked when the files moved to [archive](archive/). None has a recorded result; tick here if already done. Rehearsals, alerts, DMARC, Firewall rules, Turnstile hosts and the ESV one-week check are listed above.

- [ ] **Bible reader compliance** (Claude, Hendrik): the ESV page tests and terms re-read in [bible_feature.md](archive/bible_feature.md) B8 and B1.
- [ ] **ESV** (Hendrik, Claude): reflect any answer from Crossway in the code ([esv_build.md](archive/esv_build.md)).
- [ ] **Videos** (Hendrik): watch all four with sound and captions, get a qualified privacy check, test on iPhone and Android ([bibleproject.md](archive/bibleproject.md) steps 1a, 8a, 10).
- [ ] **New landing page and reel** (Hendrik): promote if not yet done, then check on an iPhone, an Android phone and a tablet ([landing_app.md](archive/landing_app.md)).
- [ ] **Instagram extras, optional** (Claude): a card for Instagram's in-app browser and a `/latest` short address.
- [ ] **Production checks** (Hendrik): database on the current migration with no test data, no personal data in Sentry, consent version `v2` on a new sign-up, both colour schemes on a phone and desktop ([production_checklist.md](archive/production_checklist.md)).
- [ ] **Sharing and search** (Hendrik, Claude): WhatsApp previews, Google Rich Results Test, and an optional `logo` in the Organization data.
- [ ] **Kit leftovers** (Hendrik): remove test subscribers and empty tags from the Kit spikes.
