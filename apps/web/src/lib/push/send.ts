/** The work behind `pnpm push:send`: read the arguments, call the API, say what happened. */
import { parseArgs } from "node:util";

import type { paths } from "@wotw/api-types";

type Path = paths["/v1/push/broadcasts"]["post"];
export type PushMessage = Required<Path["requestBody"]["content"]["application/json"]>;
type Result = Path["responses"]["200"]["content"]["application/json"];
export type PushTarget = { apiUrl: string; siteUrl: string; token: string; bypass?: string };
type Env = Record<string, string | undefined>;

const LIVE_API = "https://wotw-api.vercel.app";
const LIVE_SITE = "https://wordonthewater.net";
const LIMITS = "A title is at most 80 characters, a body 160, and the path starts with one /.";

export function pushArgs(argv: string[]): { message: PushMessage; live: boolean } {
  const { values } = parseArgs({
    args: argv,
    options: {
      title: { type: "string" },
      body: { type: "string" },
      url: { type: "string", default: "/" },
      "dry-run": { type: "boolean" },
      send: { type: "boolean", default: false },
      live: { type: "boolean", default: false },
    },
  });
  const { title, body, url, send, live } = values;
  if (!title) throw new Error('Give the title: --title "..."');
  if (!body) throw new Error('Give the message: --body "..."');
  if (send && values["dry-run"]) throw new Error("Use --send or --dry-run, not both.");
  return { message: { title, body, url, send }, live };
}

/** Production only with --live, with its own token so a slip cannot reach real visitors. */
export function pushTarget(env: Env, live: boolean): PushTarget {
  const need = (name: string) => {
    const value = env[name];
    if (!value) throw new Error(`${name} is not set (it is read from the root .env).`);
    return value;
  };
  const apiUrl = live ? (env.LIVE_API_BASE_URL ?? LIVE_API) : need("API_BASE_URL");
  const siteUrl = live ? LIVE_SITE : env.SITE_URL || "http://localhost:3000";
  return {
    apiUrl: apiUrl.replace(/\/+$/, ""),
    siteUrl: siteUrl.replace(/\/+$/, ""),
    token: need(live ? "LIVE_SERVICE_TOKEN" : "SERVICE_TOKEN"),
    bypass: live ? need("LIVE_API_BYPASS_SECRET") : env.API_BYPASS_SECRET,
  };
}

/** A mistyped path would send every visitor to "Page not found", so the page is opened first. */
async function checkPage(url: string, fetchImpl: typeof fetch) {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) }).catch(() => {
    throw new Error(`Could not reach ${url}, so nothing was sent.`);
  });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}, so nothing was sent.`);
  }
}

export async function runPush(
  message: PushMessage,
  target: PushTarget,
  fetchImpl: typeof fetch = fetch,
): Promise<string[]> {
  // Any other path is left for the API to refuse: it must not reach another host from here.
  if (message.url.startsWith("/")) await checkPage(target.siteUrl + message.url, fetchImpl);
  const response = await fetchImpl(`${target.apiUrl}/v1/push/broadcasts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${target.token}`,
      "Content-Type": "application/json",
      ...(target.bypass && { "x-vercel-protection-bypass": target.bypass }),
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    const reason = await response.json().then(
      (body) => body.error.message as string,
      () => "no reason given",
    );
    const hint = response.status === 422 ? ` ${LIMITS}` : "";
    throw new Error(`The API answered ${response.status}: ${reason}${hint}`);
  }
  const { status, recipients } = (await response.json()) as Result;
  const outcome = {
    dry_run: `Dry run: nothing was sent. Recipients: ${recipients}. Add --send to send it.`,
    sending: `Sending. Recipients: ${recipients}.`,
    duplicate: "Already sent in the last 24 hours, so nothing new was sent.",
  }[status];
  return [message.title, message.body, `Opens: ${message.url}`, "", outcome];
}
