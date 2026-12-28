// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ClearStudyReturn } from "@/components/study/clear-study-return";
import { ReadItLink } from "@/components/study/read-it-link";
import { StudyReturn } from "@/components/study/study-return";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const bar = () => render(<StudyReturn fallback={<span>Shore</span>} />);
const back = () => screen.queryByRole("link", { name: "Your study" });

describe("the way back from the Bible reader to the study", () => {
  it("is offered only after Read It was tapped", () => {
    bar();
    expect(back()).toBeNull();
    expect(screen.getByText("Shore")).toBeInTheDocument();
    cleanup();

    render(
      <ReadItLink href="/bible/bsb/mark/1" back="/studies/x/session-01#read-it">
        Read Mark 1
      </ReadItLink>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Read Mark 1" }));
    cleanup();

    bar();
    expect(back()).toHaveAttribute("href", "/studies/x/session-01#read-it");
    expect(screen.queryByText("Shore")).toBeNull();
  });

  it("is forgotten once a session page is open again", () => {
    sessionStorage.setItem("wotw-study-return", "/studies/x/session-01");
    render(<ClearStudyReturn />);
    bar();
    expect(back()).toBeNull();
  });

  it("ignores an address that is not on this site", () => {
    sessionStorage.setItem("wotw-study-return", "//evil.example");
    bar();
    expect(back()).toBeNull();
  });
});
