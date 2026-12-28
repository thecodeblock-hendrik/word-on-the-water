# Review instructions

## Passes
1. Does the diff match plan.md and meet every requirement in spec.md? (Small fixes with no folder: does it do what the PR says?)
2. Security (docs/security.md): input validation on web and API, service token and default deny, rate limits, secrets, personal data exposure, CSP
3. Tests: is each requirement covered, including failure cases, and written to fail first?

## What Important means here
- Personal data or prayer content in logs, Sentry, analytics or email
- A secret, real subscriber data or a real prayer request in this public repository
- Auth bypass, a missing rate limit, or account or email enumeration
- A weakened Content-Security-Policy or other security header
- Data loss, or a migration that is not backward compatible
- ESV text stored or cached, or shown without the notice and the esv.org link
- A privacy change without docs/privacy.md, src/content/privacy.ts and docs/threat-model.md updated
- The landing page JavaScript or performance budget broken
- A requirement in spec.md that is not met

## Cap the nits
Maximum 5 per review.

## Do not report
- Formatting the linter already handles
- Issues in code this PR does not touch
