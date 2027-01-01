# Privacy v1

Data inventory, retention and lawful basis for Word on the Water. Version 1, written 2026-10-31 and brought up to date 2026-11-28. **The site has been live since 2026-11-21; the launch, with the first devotional and the first weekly email, is on 28 November 2026.** Real visitor data can now be collected. Until launch day the only sign-ups are the owner's own test addresses, which are cleaned up in Kit's dashboard by hand. The sign-up (with Kit double opt-in), the Bible reader cookies and the Ask the Word chat are live. The prayer and contact forms (steps 1.4 and 1.5) are deferred past the launch, so the rows for them below describe the plan, not what runs today.

This is the engineering record the public privacy policy page is written from. The page is `/privacy` and its text is `apps/web/src/content/privacy.ts`: keep the two in step. The page lists only what is true at launch, so it leaves out the prayer and contact forms (and Postmark) until they are built. It is not legal advice; Hendrik reviews the policy text before launch.

Designed to comply with the **GDPR** and **POPIA** by default: collect the minimum, record consent, keep data only as long as listed, and delete on request.

## Data inventory

| Data | Why we hold it | Where | Lawful basis (GDPR / POPIA) |
|---|---|---|---|
| Email address and optional first name (newsletter) | Send the weekly devotional | Kit (source of truth) and a status mirror in Neon | Consent, given through double opt-in, with the time and source recorded |
| Prayer request text, optional first name and email, two consent flags | Pray for the person and reply if asked | Neon, encrypted in the application (planned, step 1.4); emailed to `prayer@wordonthewater.net` in full only if the visitor agrees | Explicit consent (special category data: religious belief, possibly health or family details) |
| Contact message: name, email, subject, text | Answer the message | Neon; notification to `hello@wordonthewater.net` | Legitimate interest in answering an enquiry the visitor started |
| Hashed IP address and hashed email (rate-limit keys) | Stop abuse and spam | Upstash Redis, as salted HMAC hashes that expire with the window | Legitimate interest in security |
| Request logs: path, status, request ID, timing | Run and debug the service | Vercel logs (short built-in retention) and later a log drain | Legitimate interest in security and operation. Bodies, emails and prayer text are never logged |
| Page analytics and Core Web Vitals | Understand reading and speed | Vercel Web Analytics and Speed Insights: cookieless, no personal profile | Legitimate interest; no consent banner is needed because nothing is stored on the device |
| Theme preference (light or dark) | Show the chosen theme without a flash | One first-party cookie (`theme`, a year) on the visitor's device | Strictly necessary for a feature the visitor asked for |
| Last Bible and passage read | Open the Bible reader in the Bible you used last, at the passage you were reading (John 3:16 on a first visit) | Two first-party cookies (`bible-version` and `bible-passage`, for example `web` and `romans.8.28-30`, a year each, no personal data) | Strictly necessary for a feature the visitor asked for |
| Reading the ESV (behind `ESV_ENABLED`, [esv_build.md](archive/esv_build.md)) | Show the chapter the visitor opened | Nothing kept. Our server asks Crossway's API for the chapter; only the chapter's reference and our API key are sent, nothing about the visitor, and the text is not stored or cached | Legitimate interest in showing what the visitor asked for |
| Chat questions (Ask the Word, behind `CHAT_ENABLED`) | Answer a question about the faith | Not stored. The text is matched in memory on our API against a local knowledge base, never sent to a third party, and never written to logs or error reports; only the outcome kind, the matched entry id and the time taken are logged (a test proves no message text reaches logs or Sentry). Personal details are rejected before use | Consent (the visitor asks the question); data minimised by design |
| Chat thread in the browser | Let a visitor ask follow-up questions | The visitor's own tab (`sessionStorage`), gone when the tab closes or when they press Clear chat; never sent to us except the new message and the ids of entries already shown. On a phone, leaving the chat clears it; the cleared thread and draft are then held in the page's memory only (never in storage) while Undo is offered, 8 seconds or longer while Undo has keyboard focus, and are dropped when the offer ends or the chat is opened afresh | Strictly necessary for a feature the visitor asked for |
| Playing a video (BibleProject videos, behind `VIDEOS_ENABLED`) | Show the video the visitor chose | Nothing on our side: no record of what is watched. Only after Play does the browser load YouTube's player from `youtube-nocookie.com`; Google then receives the visitor's IP address and browser and device details, and may set cookies or store data on the device. Seen in a test on 2026-11-28: after Play the browser also contacted `www.google.com`, `googlevideo.com`, `i.ytimg.com`, `yt3.ggpht.com` and `jnn-pa.googleapis.com` | Consent: a banner on the video pages (Accept or Decline, nothing pre-chosen), without which Play loads nothing and offers to allow it, and a notice beside the button. Whether that is enough consent under POPIA and the GDPR needs a qualified check |
| Choice about YouTube on the video pages (behind `VIDEOS_ENABLED`) | Remember whether the visitor accepted or declined | One first-party cookie (`youtube-consent`, `yes` or `no`, six months) on the visitor's device. Nothing kept on our side | Needed to respect the choice the visitor made |
| Choice about the Add to Home Screen banner | Keep the banner away for the rest of the visit once closed, or for good once the reader says the site is added | `install-notice` in `sessionStorage` (closed) or `localStorage` (added) on the visitor's device; never sent to us | Strictly necessary for a choice the visitor made |
| Bible study answers (behind `STUDIES_ENABLED`, [ADR 0015](adr/0015-bible-study-on-device.md)) | Let a reader write and keep answers to study questions. They may show religious belief and personal matters | `localStorage` (`wotw-study-answers:<study>`) on the reader's device only, until they delete them or clear the browser; never in any request, log or error report (a browser test checks requests) | Not collected by us; strictly necessary for a feature the visitor asked for |
| Bible study progress and choices (behind `STUDIES_ENABLED`) | Show finished sessions, carry on where the reader stopped, the chosen view, and the welcome until the study is started | Four first-party cookies, a year each: `study-progress-<study>` (session numbers), `study-place-<study>` (session number, section name and question number of an unfinished session, written by the browser and removed when that session is marked done), `study-view` (steps or one page) and `study-started` (Paddle out pressed or an answer written). They reach our server with page requests and are not stored there | Strictly necessary for features the visitor asked for |
| Bible study device notes (behind `STUDIES_ENABLED`) | Keep the home screen advice away after Not now; lead back to a session after reading a chapter | `study-install-later` in `localStorage` (a time, ignored after 7 days); `wotw-study-return` in `sessionStorage` (a page path); never sent to us | Strictly necessary for a choice the visitor made |
| Push subscription (behind `WEB_PUSH_ENABLED`): the push service address, its two keys, the kind of device, when, where and which wording was agreed to, failure count and last delivery | Send the notifications the visitor turned on | Neon, with the keys encrypted in the application (ADR 0006, its own key) and a hash of the address for lookup. No name, email or link to the newsletter | Consent: a button the visitor taps, then the browser's own permission prompt |
| Notifications sent (title, text, path, counts) | Avoid sending twice, keep to 10 in 7 days, resume an interrupted send | Neon. No personal data | Not personal data |
| List of notifications received (behind `WEB_PUSH_ENABLED`): title, text, path, time, read or not | Let the reader find a notification again, and mark or delete it | Cache storage (`notices-v1`) on the reader's device only, newest 20, until they delete them or clear the browser; never sent to us | Not collected by us; strictly necessary for a feature the visitor asked for |
| Prompt card put off (installed app) | Keep the invitation away for 7 days after Not now or closing it | `push-card` in `localStorage` (a time) on the device; never sent to us | Strictly necessary for a choice the visitor made |
| Bot check result | Block automated submissions | Cloudflare Turnstile, loaded only when a visitor reaches or uses the sign-up form (not on every page view); Cloudflare receives the visitor's IP address and browser signals to judge the check | Legitimate interest in security |
| Error reports | Fix faults | Sentry with the collection of personal data switched off and scrubbing before sending (web and API) | Legitimate interest; no personal data is sent |

No data about children is sought and the site is not aimed at them. We set no advertising or tracking cookies of our own. While videos are on, YouTube may set cookies or store data on the device of a visitor who presses Play, so the policy drops the line that no cookie banner is needed; the video pages have a cookie banner (Hendrik's decision, 2026-11-28), changed through "Cookie settings" in their footer.

## Retention

Enforced by a daily retention job (`/cron/retention`, 03:30 UTC, step 1.7). Prayer and contact rows carry a `delete_after` column; the other rules use status and creation time. The job deletes in our database only: Kit holds its own copy of a subscriber, and Kit's API cannot delete one.

| Data | Kept for | Then |
|---|---|---|
| Unconfirmed subscribers | 7 days | Deleted from Neon by the job. The daily Kit sync (03:00 UTC, before the job at 03:30) first marks everyone who confirmed in Kit as active, so only people who never confirmed are deleted. In Kit they stay as unconfirmed (Kit never emails them) until the owner deletes them in the Kit dashboard, a monthly task: Kit's API has no delete, and unsubscribing them through the API would block a later honest sign-up |
| Active subscribers | Until they unsubscribe, then the unsubscribe record | Deleted on request |
| Prayer requests | 90 days (`delete_after`) | Deleted or anonymised |
| Contact messages | 12 months (`delete_after`) | Deleted |
| Audit log | 1 year | Deleted |
| Email outbox (the queue of emails to send: it holds the recipient's address) | Sent: 7 days. Failed: 30 days, so the cause can be looked at | Deleted |
| Rate-limit keys | The limit window (minutes to one hour) | Expire in Redis |
| Push subscriptions | Until turned off | Deleted at once on turning off or when the push service answers 404 or 410; by the job after 5 failures in a row or 90 days without a delivery |
| Neon point-in-time recovery | At least 7 days on the paid plan | Rolls off |
| Nightly database dumps (encrypted) | 30 days from upload | Deleted by the bucket's lifecycle rule |

## Who else handles the data

| Service | Holds | Location |
|---|---|---|
| Vercel | Site, API, logs, analytics, the weekly reel videos (Vercel Blob) | `fra1` (Frankfurt) for functions; global edge network |
| Neon | The database | `aws-eu-central-1` (Frankfurt) |
| Upstash | Hashed rate-limit keys | Frankfurt, Germany (confirmed 2026-11-18) |
| Kit | Newsletter subscribers and the emails sent to them | Provider's locations |
| Google (reCAPTCHA) | Only on Kit's own hosted sign-up page, which we send returning readers to when they cannot rejoin through our form (Invisible reCAPTCHA, switched on 2026-11-21): the visitor's data goes to Google there. Never on our own site, which uses Cloudflare Turnstile | Provider's locations |
| Postmark | Notification and transactional email in transit | Provider's locations |
| Cloudflare | Turnstile bot check; R2 storage of the nightly database dumps, encrypted before upload so Cloudflare cannot read them | Turnstile global; R2 bucket in Western Europe (WEUR) |
| Sentry | Scrubbed error reports | Provider's locations |
| The browser maker's push service (Google, Mozilla, Apple, Microsoft) | While `WEB_PUSH_ENABLED` is on, and only for a visitor who turns notifications on: the push address, the time, and a message it cannot read. The browser chooses the service; we have no agreement with it to sign | Provider's locations |
| Google (YouTube) | While `VIDEOS_ENABLED` is on, and only for a visitor who presses Play: the video player. Google decides how it uses this data (it does not act for us, and there is no DPA to sign for the embedded player) | Provider's locations |
| Squarespace | DNS, and forwarding of `hello@` and `prayer@` to the owner's own mailbox | Provider's locations |
| Google (Gmail), the owner's own mailbox | Mail forwarded from `hello@` (and later `prayer@`), including consented prayer text. A personal Gmail has no signable DPA; accepted for launch because forwarding carries only mail people send us. Revisit (Google Workspace) before the prayer form is built | Provider's locations (confirmed 2026-11-18) |

Providers outside the EU and South Africa are covered by their standard contractual terms; the policy page names them. A data processing agreement (DPA) is needed with each provider that holds subscriber or prayer data: Kit, Postmark (once the forms exist), Neon, Vercel, Sentry, Cloudflare (R2 holds the encrypted dumps), Upstash.

### Data processing agreements (checked 2026-11-18)

| Provider | Status | Version | Left to do |
|---|---|---|---|
| Kit | Incorporated through its Terms (kit.com/dpa; includes EU SCCs and the UK IDTA) | Updated 9 Oct 2026 | Print kit.com/dpa to PDF (no download offered) |
| Neon | Incorporated through the Databricks DPA and the Neon schedule; an e-signed copy is optional (signing replaces any existing DPA) | Schedule 14 Oct 2026; DPA sample 21 Jul 2023 | PDF saved. Consider the e-signature before prayer requests are stored (special category data) |
| Vercel | Incorporated through its Terms, but the DPA text is written for Enterprise plans; no DPA in the dashboard on Hobby | DPA effective 31 Mar 2026 | Print vercel.com/legal/dpa to PDF; the move to Pro before launch (production_checklist.md, Part B) must include a re-check of the DPA and the commercial-use terms |
| Sentry | Accepted in the dashboard (org thecodeblock); data stored in the EU; aggregated-data use is off | v5.1.0, signed 18 Nov 2026 | None |
| Cloudflare | Incorporated through the Self-Serve Subscription Agreement | v6.4, effective 3 Apr 2026 | None (PDF saved) |
| Upstash | Incorporated through its Terms, no signature needed | Updated April 2025 | None (PDF saved). Both Redis databases (production and preview) are in Frankfurt |

Vercel's "Improve models with my data" setting was on until 2026-11-18 and was switched off that day (Settings, Data Preferences). Vercel says this stops sharing going forward only. The site was not public, so the data involved was test data and source code, not visitor data. Neither Vercel nor Google (Gmail, a personal account with no signable DPA, accepted for launch) is a gap in the public policy, but both are the first things to revisit: Vercel on the move to Pro, Google before the prayer form.

## BibleProject videos (behind `VIDEOS_ENABLED`, live, ADR 0013)

Merged 2026-11-28 (#188) and released (Hendrik confirmed it on 4 December). The qualified privacy check below has no recorded result.

The public policy describes the videos only while the flag is on. Its "Last updated" date is 13 December 2026 (the ESV release) with videos on or off (`PRIVACY_UPDATED` in `src/content/privacy.ts`, set by Hendrik); move it if the text changes again, including if the videos go live with different wording.

[YouTube's help page](https://support.google.com/youtube/answer/171780) says the API Services Terms and the Developer Policies apply to the embedded player (read 2026-11-28). What the [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), III.A, ask of a privacy policy, and where we stand. Part of that page was read word for word and the rest only in summary.

| Asked | Where we stand |
|---|---|
| Link to YouTube's Terms of Service and say that users agree to be bound by them | In the "Watching videos" item of the privacy policy. We have no separate terms page |
| Say that the site uses YouTube API Services; link the Google Privacy Policy | In the same item |
| Say what is collected, that third parties may serve content including ads, and that cookies or similar may be used | In the same item |
| Require users to agree to the privacy policy **before** they can use the features | Beside Play: "By playing, you agree to the YouTube Terms and our Privacy policy", with both links (decided 2026-11-28). There is no separate tick or button. Whether this is enough is part of the qualified check |
| Keep the policy easy to reach at all times | Linked in the footer of every page with a footer, and beside Play |

## Notifications (behind `WEB_PUSH_ENABLED`, feature 004, ADR 0011)

Not yet released. The public policy describes them only while the flag is on; set `PRIVACY_UPDATED` to the release date when it is turned on.

- **Withdraw:** "Turn off notifications" deletes the row at once; the list on the device stays until the reader deletes it. Blocking in the browser or phone leaves the row until the next send finds the address gone.
- **Access and deletion:** a row holds no name or email, so a request by email cannot be matched to it. Turning notifications off is the way to delete it, and the policy says so.
- **Also on the device:** the service worker keeps one page, `offline.html`, in the browser's cache for every visitor, with or without notifications. It holds no personal data and nothing is sent. Where notifications are on, it also keeps the list above there; it holds only messages we sent to everyone.
- **To check by a qualified person:** that a subscription can show an interest in religion, and that the consent question is clear enough for that.

## Prayer crew (proposed 2026-11-22, not built, ADR 0012)

Written ahead so the policy page can follow when it is built. Details in [prayer_crew.md](prayer_crew.md).

| Data | Why | Where | Basis and retention |
|---|---|---|---|
| Account: email, first name, when the person confirmed being 18 or older, last sign-in | Let a person sign in and be recognised by their crew | Neon | Contract (the service they asked for). Kept until the account is deleted |
| Session (opaque id in a `__Host-` cookie) | Keep a person signed in | Neon and a first-party cookie | Strictly necessary. Ends after 30 days idle, and 90 days after sign-in at most; then deleted |
| Sign-in link token (hash only) | Magic-link sign-in | Neon | 15 minutes, single use, deleted by the retention job |
| Crew, membership, invites | Let people pray together | Neon | Until the member leaves, the crew is deleted or the account is deleted |
| Invitee email address (a person who is not yet a user) | Send one invite email | Neon, Postmark | Until the invite is accepted, declined, revoked or expires (7 days), then deleted |
| Crew prayer requests and who they are shared with | Private prayer | Neon, encrypted in the application (ADR 0006); never logged or emailed | Consent. Kept until the author deletes them or the account is deleted. In the product, readable only by the author and chosen recipients; there is no admin view |

The encryption is not end to end: the server holds the key. The policy and the pages must say "encrypted, with no admin view", never "nobody can read them". Prayer accounts are for people aged 18 and over (self-declared; an account found to be a child's is deleted); the wording needs a qualified check. Access between two people who stop sharing any crew is deleted. Sign-in and invite link tokens must be kept out of analytics and logs.

New processor: Postmark (sign-in and invite emails; needs a DPA). Google is added only if Google sign-in is built. Rights: access, correction and deletion are met in the product (edit, delete a request, delete the account), with `hello@` as the fallback. The public policy and the consent wording are updated in `src/content/privacy.ts` in the same change that ships the feature.

## Rights and how they are met

- **Consent record:** each sign-up stores when it happened, which page it came from and the version of the wording shown beside the button (`consent_text_version`). The version is `v2` since the privacy-policy link was added to that line on 2026-11-14; change it whenever that wording changes.
- **Withdraw consent, unsubscribe:** the unsubscribe link in every email (Kit), or a message to `hello@wordonthewater.net`.
- **Access and a copy:** on request to `hello@wordonthewater.net`, answered within 30 days; the owner exports the person's rows from Neon and Kit.
- **Correction and deletion:** the same route; deletion removes the Neon rows and the Kit subscriber (Kit's API cannot delete a subscriber, so deleting from Kit is a dashboard action; confirmed in the step 1.3 spike), and the data ages out of backups within the retention above.
- **Complaints:** the policy names the relevant regulator (the EU authority of the visitor's country, or South Africa's Information Regulator).

## Breaches

Contain, assess, then notify. Under the GDPR the authority is told within 72 hours of becoming aware, and affected people without undue delay where the risk is high; POPIA requires notice to the Information Regulator and affected people as soon as reasonably possible. The incident runbook (step 0.10) holds the steps.

## Decisions needed from Hendrik

1. **Who is the data controller and what is the legal entity name and address** for the policy and the email footer (also required in newsletters). Answered 2026-11-14: the privacy page names Word On The Water, the registered name, and gives PO Box 6055, Port Elizabeth, Eastern Cape 6001 (the PO Box Kit prints in every email footer). If the registered name ever changes, change it there.
2. ~~Which regulator to name first.~~ Decided 2026-11-18: keep the policy as it is (South Africa's Information Regulator, and the visitor's own EU authority for EU readers).
3. ~~How long nightly dumps are kept.~~ Decided: 30 days, enforced by an R2 lifecycle rule. A dump holds deleted-on-request data until it expires, so erased data is gone from backups within 30 days.
4. ~~Upstash region and the mailbox provider.~~ Answered 2026-11-18: Upstash in Frankfurt, forwards received by Gmail.
5. ~~A data processing agreement with each provider.~~ Checked 2026-11-18, see the table above. Open: print the Kit and Vercel DPAs to PDF, review the Vercel plan (Hobby is non-commercial), and decide on Neon's optional e-signature.

6. **BibleProject videos:** a qualified person to confirm, before the videos go live, that tapping Play with the notice is enough consent under POPIA and the GDPR (and under the EU User Consent Policy that YouTube's terms point to, not yet read), and whether the line beside Play meets YouTube's "agree before access" rule. Open. A cookie banner was added on 2026-11-28 (video pages only); have it checked too, and whether Cloudflare Turnstile, on the sign-up form, sets anything that needs consent (the Cloudflare pages read that day did not say).

Keep this file in step with the code: when a feature adds a field, a service or a retention rule, update it in the same change.

## Chat notice (the line shown with the chat)

"Please don't share personal details." above the question box, and in the public policy ([privacy page](../apps/web/src/content/privacy.ts), shown only while the chat is on): the questions you type are matched against our own written answers on our server, are not stored, not sent to anyone else and not written to our logs; we keep only a count; messages that look like personal details are refused; the conversation lives only in your browser tab and is gone when you close it or press Clear chat.
