/**
 * Send a notification typed by hand. Without --send it is a dry run.
 *
 *   pnpm push:send --title "..." --body "..." [--url /series] [--send] [--live]
 *
 * Uses API_BASE_URL and SERVICE_TOKEN from the root .env; --live uses the production API with
 * LIVE_SERVICE_TOKEN and LIVE_API_BYPASS_SECRET. The page is opened first (on localhost:3000 or SITE_URL, or the live site),
 * and nothing is sent if it is not there.
 */
import { pushArgs, pushTarget, runPush } from "../src/lib/push/send.ts";

try {
  const { message, live } = pushArgs(process.argv.slice(2));
  const lines = await runPush(message, pushTarget(process.env, live));
  console.log(lines.join("\n"));
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
