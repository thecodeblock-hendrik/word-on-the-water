import { describe, expect, it, vi } from "vitest";

import { pushArgs, pushTarget, runPush } from "@/lib/push/send";

const BASE = ["--title", "Friday", "--body", "A new devotion"];
const TARGET = { apiUrl: "http://localhost:8000", token: "service-token" };

const answer = (status: number, body: unknown) =>
  vi.fn<typeof fetch>().mockResolvedValue(Response.json(body, { status }));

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
  };

  it("is the local API by default and the production one with --live", () => {
    expect(pushTarget(env, false)).toMatchObject({
      apiUrl: "http://localhost:8000",
      token: "local",
    });
    expect(pushTarget(env, true)).toMatchObject({
      apiUrl: "https://wotw-api.vercel.app",
      token: "live",
    });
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

    const [url, init] = fetchImpl.mock.calls[0];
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
});
