// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ErrorPage from "@/app/error";

afterEach(cleanup);

describe("the error page", () => {
  it("says something went wrong and Try again calls reset", () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error("boom")} reset={reset} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Something went wrong");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("fills the button with accent-ink, which has enough contrast in both schemes", () => {
    render(<ErrorPage error={new Error("boom")} reset={() => {}} />);
    const button = screen.getByRole("button", { name: "Try again" });
    expect(button.className).toMatch(/\bbg-accent-ink\b/);
    expect(button.className).toMatch(/\btext-bg\b/);
    expect(button.className).toMatch(/\bmin-h-11\b/);
    expect(button.className).not.toMatch(/bg-accent(?!-)/);
  });
});
