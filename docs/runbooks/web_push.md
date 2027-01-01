# Web Push notifications

Notifications typed and sent by hand (feature 004, [ADR 0011](../adr/0011-web-push.md), design in [web_push.md](../web_push.md)). Nothing is sent automatically.

## Settings

| Variable | Where | Notes |
|---|---|---|
| `WEB_PUSH_ENABLED` | `wotw-api` and `wotw-web` | `1` shows the control and accepts subscriptions. Unset: hidden, and the API answers 503 |
| `VAPID_PRIVATE_KEY` | `wotw-api`, Sensitive | Signs every send |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | `wotw-web` | Its public half |
| `PUSH_ENCRYPTION_KEY`, `PUSH_ENCRYPTION_KEY_ID` | `wotw-api`, the key Sensitive | Encrypts the stored subscription keys. The id is a short name such as `prod-1` |
| `LIVE_SERVICE_TOKEN` | the owner's root `.env` only | The production API's `SERVICE_TOKEN`, for `--live` |
| `LIVE_API_BYPASS_SECRET` | the owner's root `.env` only | For `--live`: the `wotw-api` project's automation bypass secret (Settings, Deployment Protection), the same value `wotw-web` holds as `API_BYPASS_SECRET` |

Preview and Production each get their own keys.

## Make the keys

Put each value straight into Vercel and the password manager. Run this twice, once for `VAPID_PRIVATE_KEY` and once for `PUSH_ENCRYPTION_KEY`:

```
openssl rand -base64 32 | tr '+/' '-_' | tr -d '='
```

The public key is derived from the private one. From the repository root:

```
read -rs KEY && export KEY   # paste VAPID_PRIVATE_KEY; it is not echoed
uv run --with cryptography python -c 'import os, sys; sys.path.insert(0, "scripts"); from setup_env import public_half; print(public_half(os.environ["KEY"]))'
unset KEY
```

## Launch

1. Set the variables above for Production, leaving `WEB_PUSH_ENABLED` unset.
2. Apply the migration ([deploy.md](deploy.md), Migrations), then promote the API and the web.
3. Set `PRIVACY_UPDATED` in `apps/web/src/content/privacy.ts` to the release date.
4. Set `WEB_PUSH_ENABLED=1` on both projects, redeploy and promote.
5. Turn notifications on with your own phone, then send one.

## Send

From `apps/web`. Without `--send` nothing is sent.

```
pnpm push:send --title "..." --body "..." --url /series --live
pnpm push:send --title "..." --body "..." --url /series --live --send
```

- Title up to 80 characters, body 160, a path on this site. The page is opened first and nothing is sent if it is missing.
- The same title, body and path within 24 hours sends nothing new; an eleventh notification in 7 days is refused.
- The dry run gives the number of recipients. A sent notification cannot be recalled, and it stays in each device's list of notifications until the reader deletes it or 20 newer ones arrive.

## When it goes wrong

Logs of `wotw-api` hold counts and reasons, never an address or a message.

| Log | Meaning | Do |
|---|---|---|
| `push_drained` | The daily run at 04:00 UTC (anywhere in that hour on Hobby), with `sent`, `expired`, `failed` | Nothing |
| `push_send_stopped`, `reason=encryption_key` | `PUSH_ENCRYPTION_KEY` or its id does not match the stored rows | Restore the key and id that wrote them |
| `push_send_stopped`, `reason=status_401` or `status_403` | The push service refuses our signature: the VAPID key is wrong or changed | Restore the key |
| `push_send_stopped`, `reason=status_400` or `status_413` | The message or its headers are wrong | Fix the code |
| `immediate_push_failed` | The send right after the command failed | The daily run finishes it |
| `push_not_configured` | A push variable is missing | Set it and redeploy |

A stopped run leaves the subscriptions as they were, and Sentry gets one message. A notification not delivered in 48 hours is dropped. To finish a send before the daily run, call `/cron/push-drain` with the cron secret.

Counts per notification, in the database: `select title, status, sent, expired, failed from push_broadcasts order by created_at desc limit 5;`

## Rotating keys

Only after a leak, because both lose every subscriber.

- **VAPID:** a subscription works only with the key it was made with. Change both halves, then delete the rows (`delete from push_subscriptions;`) and ask people to turn notifications on again; a device that still shows them as on must turn them off first.
- **Encryption key:** one key is read at a time and there is no re-encryption job, so a new key makes the stored rows unreadable. Change it with a new id, then delete the rows as above.
- **Service token:** [rotate-secrets.md](rotate-secrets.md); update `LIVE_SERVICE_TOKEN` too.

## A new push service

A browser whose push host is not on the list cannot subscribe (the visitor sees "That didn't work"). Add the host to `apps/api/app/services/push_hosts.py`, only from the vendor's own documentation, with a test.
