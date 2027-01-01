import { describe, expect, it, vi } from "vitest";

import { pushArgs, pushTarget, runPush } from "@/lib/push/send";

const BASE = ["--title", "Friday", "--body", "A new devotion"];
const TARGET = {
  apiUrl: "http://localhost:8000",
  siteUrl: "http://localhost:3000",
  token: "service-token",
};

/** The site has the page (unless told otherwise), then the API answers. */
const answer = (status: number, body: unknown, page = 200) =>
  vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: page }))
    .mockResolvedValue(Response.json(body, { status }));

describe("pushArgs", () => {
  it("is a dry run unless --send is given", () => {
    expect(pushArgs(BASE)).toEqual({
      message: { title: "Friday", body: "A new devotion", url: "/", send: false },
      live: false,
    });
    expect(pushArgs([...BASE, "--dry-run"]).message.send).toBe(false);
    expect(pushArgs([...BASE, "--send"]).message.send).toBe(true);
  });

  it("takes the path and --live", () => {
    const args = pushArgs([...BASE, "--url", "/devotionals/advent", "--live"]);
    expect(args.message.url).toBe("/devotionals/advent");
    expect(args.live).toBe(true);
  });

  it.each([
    [["--body", "b"], "--title"],
    [["--title", "t"], "--body"],
    [[...BASE, "--send", "--dry-run"], "not both"],
    [[...BASE, "--sned"], "--sned"],
  ])("refuses %j", (argv, message) => {
    expect(() => pushArgs(argv)).toThrow(message);
  });
});

describe("pushTarget", () => {
  const env = {
    API_BASE_URL: "http://localhost:8000/",
    SERVICE_TOKEN: "local",
    LIVE_SERVICE_TOKEN: "live",
    API_BYPASS_SECRET: "preview-bypass",
    LIVE_API_BYPASS_SECRET: "live-bypass",
  };

  it("is the local API by default and the production one with --live", () => {
    expect(pushTarget(env, false)).toMatchObject({
      apiUrl: "http://localhost:8000",
      siteUrl: "http://localhost:3000",
      token: "local",
    });
    expect(pushTarget(env, true)).toMatchObject({
      apiUrl: "https://wotw-api.vercel.app",
      siteUrl: "https://wordonthewater.net",
      token: "live",
    });
  });

  it("looks for the page on the production site with --live, whatever SITE_URL says", () => {
    const local = { ...env, SITE_URL: "http://localhost:3005/" };
    expect(pushTarget(local, false).siteUrl).toBe("http://localhost:3005");
    expect(pushTarget(local, true).siteUrl).toBe("https://wordonthewater.net");
  });

  // The production API is behind Vercel's login wall, which only its bypass secret passes.
  it("passes the production API's protection with its own secret", () => {
    expect(pushTarget(env, true).bypass).toBe("live-bypass");
    expect(pushTarget(env, false).bypass).toBe("preview-bypass");
    expect(() => pushTarget({ LIVE_SERVICE_TOKEN: "live" }, true)).toThrow(
      "LIVE_API_BYPASS_SECRET",
    );
  });

  it("names the missing setting", () => {
    expect(() => pushTarget({}, true)).toThrow("LIVE_SERVICE_TOKEN");
    expect(() => pushTarget({}, false)).toThrow("API_BASE_URL");
  });
});

describe("runPush", () => {
  const message = { title: "Friday", body: "A new devotion", url: "/", send: false };

  it("posts the message and shows it with the number of recipients", async () => {
    const fetchImpl = answer(200, { status: "dry_run", recipients: 12 });

    const lines = await runPush(message, TARGET, fetchImpl);

    const [url, init] = fetchImpl.mock.calls[1];
    expect(url).toBe("http://localhost:8000/v1/push/broadcasts");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer service-token");
    expect(JSON.parse(init?.body as string)).toEqual(message);
    expect(lines.join("\n")).toContain("Friday\nA new devotion\nOpens: /");
    expect(lines.join("\n")).toContain("Dry run: nothing was sent. Recipients: 12");
  });

  it.each([
    ["sending", "Sending. Recipients: 3"],
    ["duplicate", "Already sent in the last 24 hours, so nothing new was sent."],
  ])("says what happened: %s", async (status, expected) => {
    const lines = await runPush(message, TARGET, answer(200, { status, recipients: 3 }));
    expect(lines.join("\n")).toContain(expected);
  });

  it.each([
    [409, { error: { message: "Already 10 notifications in the last 7 days." } }, "Already 10"],
    [422, { error: { message: "Invalid request." } }, "title is at most 80"],
    [503, { error: { message: "Notifications are not available right now." } }, "not available"],
  ])("fails with a reason on %i", async (status, body, expected) => {
    await expect(runPush(message, TARGET, answer(status, body))).rejects.toThrow(expected);
  });

  it("opens the page before anything is sent", async () => {
    const fetchImpl = answer(200, { status: "sending", recipients: 1 });
    await runPush({ ...message, url: "/series", send: true }, TARGET, fetchImpl);
    expect(fetchImpl.mock.calls[0][0]).toBe("http://localhost:3000/series");
  });

  it.each([true, false])("stops at a page that is not there (send: %s)", async (send) => {
    const fetchImpl = answer(200, {}, 404);
    await expect(
      runPush({ ...message, url: "/devotionals", send }, TARGET, fetchImpl),
    ).rejects.toThrow("http://localhost:3000/devotionals answered 404, so nothing was sent.");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("names the site it cannot reach", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("fetch failed"));
    await expect(runPush(message, TARGET, fetchImpl)).rejects.toThrow(
      "Could not reach http://localhost:3000/, so nothing was sent.",
    );
  });

  // Added to the site's address, such a path would reach another host; the API refuses it.
  it("opens nothing for a path that does not start with a slash", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ error: { message: "Invalid." } }, { status: 422 }));
    await expect(
      runPush({ ...message, url: ".elsewhere.test" }, TARGET, fetchImpl),
    ).rejects.toThrow("422");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
