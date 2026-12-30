// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import StudiesPage, { generateMetadata as listMetadata } from "@/app/studies/page";
import StudyPage, { generateMetadata } from "@/app/studies/[slug]/page";
import { isStudiesEnabled } from "@/lib/studies/flag";

let done: string | undefined;
let place: string | undefined;
let view: string | undefined;
let started = true;
vi.mock("next/headers", () => ({
  cookies: async () => ({
    has: () => started,
    get: (name: string) => {
      const value = name.startsWith("study-progress")
        ? done
        : name.startsWith("study-place")
          ? place
          : view;
      return value ? { value } : undefined;
    },
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  notFound: () => {
    throw new Error("not found");
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });
const home = async () => render(await StudyPage(params("who-then-is-this")));

it("is off unless STUDIES_ENABLED is 1", () => {
  expect(isStudiesEnabled({})).toBe(false);
  expect(isStudiesEnabled({ STUDIES_ENABLED: "0" })).toBe(false);
  expect(isStudiesEnabled({ STUDIES_ENABLED: "1" })).toBe(true);
});

describe("with studies off", () => {
  it("has no study list or study home, and no metadata for them", async () => {
    vi.stubEnv("STUDIES_ENABLED", "0");
    await expect(StudiesPage()).rejects.toThrow("not found");
    expect(() => listMetadata()).toThrow("not found");
    await expect(home()).rejects.toThrow("not found");
    await expect(generateMetadata(params("who-then-is-this"))).rejects.toThrow("not found");
  });
});

describe("with studies on", () => {
  const on = () => vi.stubEnv("STUDIES_ENABLED", "1");

  it("lists the study with a link to it", async () => {
    on();
    render(await StudiesPage());
    expect(screen.getByRole("link", { name: /Who Then Is This\?/ })).toHaveAttribute(
      "href",
      "/studies/who-then-is-this",
    );
  });

  it("is not found for an unknown study", async () => {
    on();
    await expect(StudyPage(params("nothing"))).rejects.toThrow("not found");
  });

  it("shows the title, the anchor verse and no progress yet", async () => {
    on();
    await home();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Who Then Is This?");
    expect(screen.getByText("Mark 4:41 (ESV)")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "0 of 17 sessions done" })).toBeInTheDocument();
    expect(screen.getByText("About this study")).toBeInTheDocument();
  });

  it("shows the five sets and their sessions in order", async () => {
    on();
    await home();
    const sets = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(sets).toEqual([
      "By the Lake",
      "Across the Water",
      "On the Road",
      "Into the City",
      "The Cross and the Dawn",
    ]);
    const rows = screen
      .getAllByRole("list", { name: /^Set \d/ })
      .flatMap((list) => within(list).getAllByRole("listitem"));
    expect(rows).toHaveLength(17);
    expect(rows[0]).toHaveTextContent("Start here");
    expect(rows[0]).toHaveTextContent("Called from the Water's Edge");
    expect(rows[13]).toHaveTextContent("14aBailing, Part 1");
    expect(rows[16]).toHaveTextContent("First Light");
  });
});

it("links every session from the study home", async () => {
  vi.stubEnv("STUDIES_ENABLED", "1");
  await home();
  const links = screen
    .getAllByRole("list", { name: /^Set \d/ })
    .flatMap((list) => within(list).getAllByRole("link"));
  expect(links).toHaveLength(17);
  expect(links[13]).toHaveAttribute("href", "/studies/who-then-is-this/session-14a");
});

it("ticks the sessions done, counts them and marks what is up next", async () => {
  vi.stubEnv("STUDIES_ENABLED", "1");
  done = "session-01.session-02";
  await home();
  done = undefined;
  expect(screen.getByRole("img", { name: "2 of 17 sessions done" })).toBeInTheDocument();
  const rows = screen
    .getAllByRole("list", { name: /^Set \d/ })
    .flatMap((list) => within(list).getAllByRole("listitem"));
  expect(rows[0]).toHaveTextContent("completed");
  expect(rows[1]).toHaveTextContent("completed");
  expect(rows[2]).toHaveTextContent("Up next");
  expect(rows[2]).toHaveTextContent("Your True Crew");
  expect(rows[3]).not.toHaveTextContent("completed");
});

it("counts the sessions done in each set", async () => {
  vi.stubEnv("STUDIES_ENABLED", "1");
  done = "session-01.session-02";
  await home();
  done = undefined;
  expect(screen.getByText("2 of 4 done")).toBeInTheDocument();
  expect(screen.getByText("0 of 3 done", { selector: "#set-2 *" })).toBeInTheDocument();
});

describe("a session in progress on the study home", () => {
  beforeEach(() => {
    vi.stubEnv("STUDIES_ENABLED", "1");
    done = "session-01";
    place = "session-02.look-closer.2";
    view = undefined;
    started = true;
  });
  afterEach(() => {
    done = place = view = undefined;
    started = true;
  });

  const row = () => screen.getByRole("link", { name: /In progress/ });

  it("is labelled and opens at the saved step and question", async () => {
    await home();
    expect(row()).toHaveTextContent("Not for the Strong Swimmers");
    expect(row()).toHaveAttribute(
      "href",
      "/studies/who-then-is-this/session-02?step=look-closer&q=2",
    );
    expect(screen.queryByText(/Up next|Start here/)).toBeNull();
  });

  it("opens at the saved section for a reader on one page", async () => {
    view = "page";
    await home();
    expect(row()).toHaveAttribute("href", "/studies/who-then-is-this/session-02#look-closer");
  });

  it("can be any unfinished session, not only the next one", async () => {
    place = "session-05.conditions.1";
    await home();
    expect(row()).toHaveAttribute("href", "/studies/who-then-is-this/session-05?step=conditions");
    expect(screen.queryByText("Up next")).toBeNull();
  });

  it("leaves the list as it was without a saved place", async () => {
    place = undefined;
    await home();
    expect(screen.queryByText("In progress")).toBeNull();
    expect(screen.getByRole("link", { name: /Up next/ })).toHaveAttribute(
      "href",
      "/studies/who-then-is-this/session-02",
    );
  });

  it("does not welcome a reader who has a place", async () => {
    done = undefined;
    started = false;
    await home();
    expect(screen.queryByRole("link", { name: "Start session 1" })).toBeNull();
  });
});

describe("the list of studies", () => {
  const all = [...Array(13).keys()]
    .map((i) => `session-${String(i + 1).padStart(2, "0")}`)
    .concat("session-14a", "session-14b", "session-15", "session-16")
    .join(".");
  const card = async () => {
    render(await StudiesPage());
    return screen.getByRole("link", { name: /Who Then Is This\?/ });
  };

  beforeEach(() => vi.stubEnv("STUDIES_ENABLED", "1"));
  afterEach(() => {
    done = place = undefined;
  });

  it.each([
    ["a saved place", undefined, "session-01.conditions.1"],
    ["some sessions done", "session-01", undefined],
  ])("offers to continue a study with %s", async (_, finished, saved) => {
    done = finished;
    place = saved;
    const link = await card();
    expect(link).toHaveTextContent("In progress");
    expect(link).toHaveTextContent("Continue study");
    expect(link).toHaveAttribute("href", "/studies/who-then-is-this");
  });

  it.each([
    ["not started", undefined],
    ["finished", all],
  ])("offers to open a study that is %s", async (_, finished) => {
    done = finished;
    const link = await card();
    expect(link).toHaveTextContent("Open the study");
    expect(link).not.toHaveTextContent("In progress");
  });
});
