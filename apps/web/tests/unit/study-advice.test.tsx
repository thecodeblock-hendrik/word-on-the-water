// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnswerBox } from "@/components/study/answer-box";
import { CopyAnswers } from "@/components/study/copy-answers";
import { HomeScreenAdvice } from "@/components/study/home-screen-advice";
import { StepButtons } from "@/components/study/step-buttons";
import { Welcome } from "@/components/study/welcome";
import { saveAnswer } from "@/lib/studies/answers";

vi.mock("@/lib/actions/study-done", () => ({ markSessionDone: vi.fn() }));

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) Chrome/140.0 Mobile Safari/537.36";
const groups = [
  { title: "Session 1: Called", questions: [{ id: "q1", text: "What did they leave?" }] },
  { title: "Session 2: Strong", questions: [{ id: "q2", text: "Who came?" }] },
];

function browser(agent = IPHONE, installed = false) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(agent);
  vi.stubGlobal("matchMedia", () => ({ matches: installed }));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = "study-started=; Max-Age=0; Path=/";
});

const card = () => screen.queryByRole("complementary", { name: "Keep the study one tap away" });
const advice = (place: "intro" | "card") =>
  render(<HomeScreenAdvice study="a" place={place} groups={groups} />);

describe("the Add to Home Screen advice", () => {
  it("tells an iPhone reader with no answers to add it before starting", () => {
    browser();
    advice("intro");
    expect(card()).toHaveTextContent("before you start");
    fireEvent.click(screen.getByRole("button", { name: "Show me how" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("once answers are saved, leaves the intro and says to copy them first", () => {
    browser();
    saveAnswer("a", "q1", "Their nets");
    advice("intro");
    expect(card()).toBeNull();
    cleanup();
    advice("card");
    expect(card()).toHaveTextContent("stay in Safari");
    expect(screen.getByRole("button", { name: "Copy my answers" })).toBeInTheDocument();
  });

  it.each([
    ["on Android", ANDROID, false],
    ["in the installed app", IPHONE, true],
    ["inside another app's browser", `${IPHONE} Instagram`, false],
  ])("is not shown %s", (_, agent, installed) => {
    browser(agent, installed);
    advice("card");
    expect(card()).toBeNull();
  });

  it("is not shown to someone who said they already added the site", () => {
    browser();
    localStorage.setItem("install-notice", "added");
    advice("card");
    expect(card()).toBeNull();
  });

  it("stays away for 7 days after Not now", () => {
    browser();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-02"));
    advice("card");
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(card()).toBeNull();
    cleanup();
    vi.setSystemTime(new Date("2027-01-08"));
    advice("card");
    expect(card()).toBeNull();
    cleanup();
    vi.setSystemTime(new Date("2027-01-10"));
    advice("card");
    expect(card()).not.toBeNull();
  });
});

describe("Copy my answers", () => {
  const copy = () => screen.queryByRole("button", { name: "Copy my answers" });

  it("is offered only once something is written", () => {
    render(<CopyAnswers study="a" groups={groups} />);
    expect(copy()).toBeNull();
  });

  it("copies each answered question under its session", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    saveAnswer("a", "q2", "A paralysed man");
    render(<CopyAnswers study="a" groups={groups} />);
    fireEvent.click(copy()!);
    expect(await screen.findByText("Copied.")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("Session 2: Strong\n\nWho came?\nA paralysed man");
  });

  it("shows the text to copy by hand when the clipboard is refused", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => Promise.reject() } });
    saveAnswer("a", "q1", "Their nets");
    render(<CopyAnswers study="a" groups={groups} />);
    fireEvent.click(copy()!);
    const box = await screen.findByRole("textbox", { name: "Your answers" });
    expect((box as HTMLTextAreaElement).value).toContain("Their nets");
  });
});

describe("the welcome", () => {
  const start = "/studies/a/session-01";

  // A card in the page, not a pop-up: it paints with the page and works without JavaScript.
  it("is part of the page, with a way in and a way down to the sessions", () => {
    render(<Welcome start={start} />);
    expect(screen.getByRole("region", { name: "Who then is this?" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("link", { name: "Start session 1" })).toHaveAttribute("href", start);
    expect(screen.getByRole("link", { name: "Look around first" })).toHaveAttribute(
      "href",
      "#sessions",
    );
  });
});

describe("what counts as starting the study", () => {
  const started = () => document.cookie.includes("study-started=1");
  const buttons = (place: { step: number; q: number } | null) => (
    <StepButtons
      study="a"
      session="session-01"
      path="/studies/a/session-01"
      place={place}
      questions={2}
      again={false}
    />
  );

  it("is pressing Paddle out", () => {
    render(buttons(null));
    expect(started()).toBe(false);
    fireEvent.click(screen.getByRole("link", { name: "Paddle out" }));
    expect(started()).toBe(true);
  });

  it("is writing an answer, but not an empty one", () => {
    render(
      <AnswerBox study="a" id="session-01-1">
        A question
      </AnswerBox>,
    );
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "  " } });
    expect(started()).toBe(false);
    fireEvent.change(box, { target: { value: "Their nets" } });
    expect(started()).toBe(true);
  });
});
