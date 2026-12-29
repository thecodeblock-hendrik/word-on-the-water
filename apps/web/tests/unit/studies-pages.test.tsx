// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import StudiesPage, { generateMetadata as listMetadata } from "@/app/studies/page";
import StudyPage, { generateMetadata } from "@/app/studies/[slug]/page";
import { isStudiesEnabled } from "@/lib/studies/flag";

let done: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({
    has: () => true,
    get: (name: string) =>
      name.startsWith("study-progress") && done ? { value: done } : undefined,
  }),
}));

vi.mock("next/navigation", () => ({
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
    expect(() => StudiesPage()).toThrow("not found");
    expect(() => listMetadata()).toThrow("not found");
    await expect(home()).rejects.toThrow("not found");
    await expect(generateMetadata(params("who-then-is-this"))).rejects.toThrow("not found");
  });
});

describe("with studies on", () => {
  const on = () => vi.stubEnv("STUDIES_ENABLED", "1");

  it("lists the study with a link to it", () => {
    on();
    render(StudiesPage());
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
