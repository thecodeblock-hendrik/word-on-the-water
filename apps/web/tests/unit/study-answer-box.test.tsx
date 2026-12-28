// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnswerBox } from "@/components/study/answer-box";
import { DeleteAnswers } from "@/components/study/delete-answers";
import { readAnswers, saveAnswer } from "@/lib/studies/answers";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

const box = (
  <AnswerBox study="a" id="q1">
    What did they leave?
  </AnswerBox>
);
const field = () => screen.getByRole("textbox", { name: "What did they leave?" });

describe("an answer box", () => {
  it("is only the question without JavaScript, as nothing could be saved", () => {
    const html = renderToString(box);
    expect(html).toContain("What did they leave?");
    expect(html).not.toContain("<textarea");
  });

  it("saves as you type, says where, and shows it again", () => {
    render(box);
    expect(screen.getByText("Saved on this device only")).toBeInTheDocument();
    fireEvent.change(field(), { target: { value: "Their nets" } });
    expect(readAnswers("a")).toEqual({ q1: "Their nets" });
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    cleanup();
    render(box);
    expect(field()).toHaveValue("Their nets");
  });

  it("keeps the words on screen and warns when they cannot be saved", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full");
    });
    render(box);
    fireEvent.change(field(), { target: { value: "Their nets" } });
    expect(field()).toHaveValue("Their nets");
    expect(screen.getByRole("status")).toHaveTextContent("Not saved");
  });
});

describe("Delete my answers", () => {
  const start = () => screen.getByRole("button", { name: "Delete my answers" });

  it("asks on the page first, and can be called off", () => {
    saveAnswer("a", "q1", "Their nets");
    render(<DeleteAnswers study="a" />);
    fireEvent.click(start());
    fireEvent.click(screen.getByRole("button", { name: "Keep them" }));
    expect(readAnswers("a")).toEqual({ q1: "Their nets" });
  });

  it("deletes once confirmed, and the boxes empty", () => {
    saveAnswer("a", "q1", "Their nets");
    render(
      <>
        {box}
        <DeleteAnswers study="a" />
      </>,
    );
    fireEvent.click(start());
    fireEvent.click(screen.getByRole("button", { name: "Yes, delete them" }));
    expect(readAnswers("a")).toEqual({});
    expect(field()).toHaveValue("");
    expect(screen.getByText("Your answers are deleted.")).toBeInTheDocument();
  });
});
