// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SessionPage, { generateMetadata } from "@/app/studies/[slug]/[session]/page";

let view: string | undefined;
let done: string | undefined;
let place: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = name === "study-view" ? view : name.startsWith("study-place") ? place : done;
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

beforeEach(() => {
  // The step 3 tests are about the whole session on one page.
  view = "page";
  done = undefined;
  place = undefined;
  vi.stubEnv("STUDIES_ENABLED", "1");
  vi.stubEnv("BIBLE_ENABLED", "1");
  vi.stubEnv("ESV_ENABLED", "0");
  vi.stubEnv("DEVOTIONAL_TODAY", "2026-12-05");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const params = (session: string, slug = "who-then-is-this") => ({
  params: Promise.resolve({ slug, session }),
});
const open = (session: string, search: Record<string, string> = {}, slug?: string) =>
  SessionPage({ ...params(session, slug), searchParams: Promise.resolve(search) });
const show = async (session: string, search?: Record<string, string>) =>
  render(await open(session, search));
const readIt = () => screen.queryByRole("link", { name: /^Read Mark/ });

describe("a session page", () => {
  it("is not found with studies off, or for an unknown session or study", async () => {
    await expect(open("session-99")).rejects.toThrow("not found");
    await expect(open("session-01", {}, "nothing")).rejects.toThrow("not found");
    vi.stubEnv("STUDIES_ENABLED", "0");
    await expect(open("session-01")).rejects.toThrow("not found");
    await expect(generateMetadata(params("session-01"))).rejects.toThrow("not found");
  });

  it("shows every section in order, with a chip for each, and no group notes", async () => {
    await show("session-01");
    const names = [
      "The Lineup",
      "Read It",
      "Conditions",
      "Look Closer",
      "The Word",
      "Paddle Out",
      "Pray",
      "Go Deeper",
    ];
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Called from the Water's Edge",
    );
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(names);
    const chips = screen.getByRole("navigation", { name: "Sections" }).querySelectorAll("a");
    expect([...chips].map((a) => a.textContent)).toEqual(names);
    for (const chip of chips) {
      expect(document.querySelector(chip.getAttribute("href")!)).not.toBeNull();
    }
    expect(screen.queryByText(/Praying together/)).toBeNull();
  });

  it("opens the chapter in the BSB when the ESV is off, and says the quotes are ESV", async () => {
    await show("session-01");
    expect(readIt()).toHaveAttribute("href", "/bible/bsb/mark/1");
    expect(screen.getByText(/quotes in this study are from the ESV/)).toBeInTheDocument();
  });

  it("has a short Read It label for the last session", async () => {
    await show("session-16");
    expect(readIt()).toHaveTextContent(/^Read Mark 16$/);
    expect(readIt()).toHaveAttribute("href", "/bible/bsb/mark/16");
  });

  it.each([
    ["session-14a", "/bible/esv/mark/14?v=1-31"],
    ["session-14b", "/bible/esv/mark/14?v=32-72"],
  ])("opens the ESV at the right verses for %s", async (session, href) => {
    vi.stubEnv("ESV_ENABLED", "1");
    vi.stubEnv("ESV_API_KEY", "k");
    await show(session);
    expect(readIt()).toHaveAttribute("href", href);
    expect(screen.queryByText(/quotes in this study are from the ESV/)).toBeNull();
  });

  it("has no Read It link while the Bible reader is off", async () => {
    vi.stubEnv("BIBLE_ENABLED", "0");
    await show("session-01");
    expect(readIt()).toBeNull();
  });

  it("shows the Crossway notice and the esv.org link", async () => {
    await show("session-01");
    expect(screen.getByText(/Crossway/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "www.esv.org" })).toBeInTheDocument();
  });

  it("links a related devotional only once it is published", async () => {
    const related = () => screen.queryByRole("link", { name: /Related devotional/ });
    await show("session-04");
    expect(related()).toBeNull();
    cleanup();
    vi.stubEnv("DEVOTIONAL_TODAY", "2028-01-01");
    await show("session-04");
    expect(related()).toHaveAttribute("href", "/devotionals/wind-and-sea-01-who-then-is-this");
  });

  it("links the sessions on either side", async () => {
    await show("session-01");
    expect(screen.queryByRole("link", { name: /Previous session/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Next session/ })).toHaveAttribute(
      "href",
      "/studies/who-then-is-this/session-02",
    );
    cleanup();
    await show("session-16");
    expect(screen.queryByRole("link", { name: /Next session/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Previous session/ })).toHaveAttribute(
      "href",
      "/studies/who-then-is-this/session-15",
    );
  });
});

describe("a session in steps", () => {
  beforeEach(() => {
    view = undefined;
  });
  const step = (search: Record<string, string>) => show("session-01", search);
  const shown = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
  const link = (name: string) => screen.getByRole("link", { name });
  const base = "/studies/who-then-is-this/session-01";

  it("starts with the seven steps, their times and one button", async () => {
    await step({});
    const rows = screen.getByRole("list", { name: "The seven steps" }).children;
    expect(rows).toHaveLength(7);
    expect(rows[0]).toHaveTextContent("The Lineup");
    expect(rows[0]).toHaveTextContent("2 min");
    expect(link("Paddle out")).toHaveAttribute("href", `${base}?step=the-lineup`);
    expect(shown()).toEqual([]);
  });

  it("shows one step, with Back, Next and how far along", async () => {
    await step({ step: "conditions" });
    expect(shown()).toEqual(["Conditions"]);
    expect(screen.getByText("Conditions · 3 of 7")).toBeInTheDocument();
    expect(link("Back")).toHaveAttribute("href", `${base}?step=read-it`);
    expect(link("Next: Look Closer")).toHaveAttribute("href", `${base}?step=look-closer`);
    expect(link("Close")).toHaveAttribute("href", base);
  });

  it("asks one Look Closer question at a time", async () => {
    await step({ step: "look-closer", q: "2" });
    expect(screen.getByText("Question 2 of 3")).toBeInTheDocument();
    const asked = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(asked).toEqual([expect.stringContaining("What amazed people")]);
    expect(link("Skip for now")).toHaveAttribute("href", `${base}?step=look-closer&q=3`);
    expect(link("Next question")).toHaveAttribute("href", `${base}?step=look-closer&q=3`);
  });

  it("ends on Pray, with Go Deeper and a button that finishes", async () => {
    await step({ step: "pray" });
    expect(shown()).toEqual(["Pray", "Go Deeper"]);
    expect(screen.getByRole("button", { name: "Amen · finish" })).toBeInTheDocument();
  });

  it("keeps every section in the page for search engines", async () => {
    const { container } = await step({ step: "conditions" });
    expect(container.querySelectorAll("section")).toHaveLength(8);
  });
});

describe("a finished session", () => {
  const base = "/studies/who-then-is-this";
  const banner = () => screen.queryByText(/^Completed ✓/);

  it("shows this week's step, the memory verse and what is next", async () => {
    view = undefined;
    await show("session-01", { step: "done" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("You paddled out.");
    expect(screen.getByText("Session 1 is done.")).toBeInTheDocument();
    expect(screen.getByText("This week")).toBeInTheDocument();
    expect(screen.getByText("Memory verse")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Not for the Strong Swimmers/ })).toHaveAttribute(
      "href",
      `${base}/session-02`,
    );
    expect(screen.getByRole("link", { name: "Back to the study" })).toHaveAttribute("href", base);
    expect(screen.getByText(/Crossway/)).toBeInTheDocument();
  });

  it("ends differently after the last session", async () => {
    await show("session-16", { step: "done" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("You made it to shore.");
    expect(screen.getByText(/Truly this man was the Son of God/)).toBeInTheDocument();
    expect(screen.queryByText("Up next")).toBeNull();
  });

  it("can be marked as done from the one-page view, once", async () => {
    await show("session-01");
    expect(screen.getByRole("button", { name: "Mark as done" })).toBeInTheDocument();
    expect(banner()).toBeNull();
    cleanup();
    done = "session-01";
    await show("session-01");
    expect(screen.queryByRole("button", { name: "Mark as done" })).toBeNull();
    expect(banner()).not.toBeNull();
  });

  it("says so when reopened, and offers to go through it again", async () => {
    view = undefined;
    done = "session-01";
    await show("session-01");
    expect(banner()).not.toBeNull();
    expect(screen.getByRole("link", { name: "Go through it again" })).toHaveAttribute(
      "href",
      `${base}/session-01?step=the-lineup`,
    );
  });
});

it("offers Copy my answers once on the completion screen, also on an iPhone", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("(iPhone) Safari/604.1");
  localStorage.setItem(
    "wotw-study-answers:who-then-is-this",
    JSON.stringify({ "session-01:look-closer:0.0": "Their nets" }),
  );
  await show("session-01", { step: "done" });
  expect(screen.getByRole("complementary")).toHaveTextContent("Copy my answers");
  expect(screen.getAllByRole("button", { name: "Copy my answers" })).toHaveLength(1);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("the Bible button", () => {
  const base = "/studies/who-then-is-this/session-01";
  const button = () => screen.queryByRole("link", { name: "Bible: read Mark 1" });

  it.each([
    ["one page", "page", {}],
    ["the intro", undefined, {}],
    ["a step", undefined, { step: "conditions" }],
  ])("sits with Steps and One page on %s", async (_, chosen, search) => {
    view = chosen;
    await show("session-01", search);
    expect(button()).toHaveAttribute("href", "/bible/bsb/mark/1");
    expect(screen.getAllByRole("form", { name: "How to read" })).toHaveLength(1);
  });

  it.each([
    [{}, base],
    [{ step: "look-closer", q: "2" }, `${base}?step=look-closer&q=2`],
  ])("remembers the way back from %o", async (search, back) => {
    view = undefined;
    await show("session-01", search);
    fireEvent.click(button()!);
    expect(sessionStorage.getItem("wotw-study-return")).toBe(back);
  });

  it("is not offered while the Bible reader is off", async () => {
    vi.stubEnv("BIBLE_ENABLED", "0");
    await show("session-01");
    expect(button()).toBeNull();
    expect(screen.getByRole("form", { name: "How to read" })).toBeInTheDocument();
  });
});

describe("section cards", () => {
  const card = (name: string) => screen.getByRole("region", { name });

  it("give each step its number and short description", async () => {
    await show("session-01");
    expect(card("The Lineup")).toHaveTextContent("1The LineupA story to start");
    expect(card("Pray")).toHaveTextContent("7PrayTalk to God about it");
  });

  it("leave Go Deeper without a number, as it is not one of the steps", async () => {
    await show("session-01");
    expect(card("Go Deeper")).toHaveTextContent(/^Go Deeper/);
  });
});

describe("saving the place in the step view", () => {
  const saved = () => document.cookie.match(/study-place-who-then-is-this=([^;]*)/)?.[1];

  beforeEach(() => {
    view = "steps";
    document.cookie = "study-place-who-then-is-this=; Max-Age=0; Path=/";
  });

  it("saves the step shown", async () => {
    await show("session-01", { step: "conditions" });
    expect(saved()).toBe("session-01.conditions.1");
  });

  it("saves the Look Closer question, and a later step or session replaces it", async () => {
    await show("session-01", { step: "look-closer", q: "2" });
    expect(saved()).toBe("session-01.look-closer.2");
    cleanup();
    await show("session-02", { step: "pray" });
    expect(saved()).toBe("session-02.pray.1");
  });

  it("saves nothing on the intro or the completion screen", async () => {
    await show("session-01");
    cleanup();
    await show("session-01", { step: "done" });
    expect(saved()).toBeUndefined();
  });

  it("saves nothing while a finished session is gone through again", async () => {
    done = "session-01";
    await show("session-01", { step: "conditions" });
    expect(saved()).toBeUndefined();
  });
});

describe("the intro of the session in progress", () => {
  const path = "/studies/who-then-is-this/session-01";
  const steps = () => screen.getByRole("list", { name: "The seven steps" });
  const link = (name: string | RegExp) => screen.queryByRole("link", { name });

  beforeEach(() => {
    view = "steps";
    place = "session-01.look-closer.2";
  });

  it("marks the saved step in the list and leads back to it", async () => {
    await show("session-01");
    const row = within(steps()).getByRole("link");
    expect(row).toHaveTextContent("In progress");
    expect(row).toHaveTextContent("Look Closer");
    expect(row).toHaveAttribute("href", `${path}?step=look-closer&q=2`);
  });

  it("offers Continue and Start again in place of Paddle out", async () => {
    await show("session-01");
    expect(link("Continue: Look Closer")).toHaveAttribute("href", `${path}?step=look-closer&q=2`);
    expect(link("Start again")).toHaveAttribute("href", `${path}?step=the-lineup`);
    expect(link("Paddle out")).toBeNull();
  });

  it("shows Pray for a place in Go Deeper", async () => {
    place = "session-01.go-deeper.1";
    await show("session-01");
    expect(within(steps()).getByRole("link")).toHaveTextContent("Pray");
  });

  it.each([
    ["another session", "session-02.pray.1", undefined],
    ["a finished session", "session-01.pray.1", "session-01"],
  ])("is not marked for %s", async (_, saved, finished) => {
    place = saved;
    done = finished;
    await show("session-01");
    expect(within(steps()).queryByRole("link")).toBeNull();
    expect(screen.queryByText("In progress")).toBeNull();
    expect(link("Start again")).toBeNull();
  });
});

describe("the place on one page", () => {
  const saved = () => document.cookie.match(/study-place-who-then-is-this=([^;]*)/)?.[1];
  const marked = () => screen.queryByText("You are here")?.closest("section")?.id;

  /** Put a section at the top of the screen (-1 is above the first) and scroll. */
  const scrollTo = (index: number) => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const at = [...document.querySelectorAll("section[id]")].indexOf(this);
      return { top: at <= index ? 0 : 500 } as DOMRect;
    });
    fireEvent.scroll(window);
  };

  beforeEach(() => {
    view = "page";
    document.cookie = "study-place-who-then-is-this=; Max-Age=0; Path=/";
  });
  afterEach(() => vi.restoreAllMocks());

  it("saves nothing on opening, or above the first section", async () => {
    await show("session-01");
    scrollTo(-1);
    expect(saved()).toBeUndefined();
  });

  it("saves the section scrolled to", async () => {
    await show("session-01");
    scrollTo(2);
    expect(saved()).toBe("session-01.conditions.1");
    scrollTo(7);
    expect(saved()).toBe("session-01.go-deeper.1");
  });

  it("keeps the Look Closer question saved in the step view", async () => {
    place = "session-01.look-closer.3";
    await show("session-01");
    scrollTo(3);
    expect(saved()).toBe("session-01.look-closer.3");
  });

  it("saves nothing while a finished session is read again", async () => {
    done = "session-01";
    await show("session-01");
    scrollTo(2);
    expect(saved()).toBeUndefined();
  });

  it("marks the saved section", async () => {
    place = "session-01.conditions.1";
    await show("session-01");
    expect(marked()).toBe("conditions");
    expect(screen.getAllByText("You are here")).toHaveLength(1);
  });

  it.each([
    ["no place", undefined, undefined],
    ["another session's place", "session-02.pray.1", undefined],
    ["a finished session", "session-01.pray.1", "session-01"],
  ])("marks nothing with %s", async (_, value, finished) => {
    place = value;
    done = finished;
    await show("session-01");
    expect(marked()).toBeUndefined();
  });
});
