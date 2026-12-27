// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FollowCta } from "@/components/layout/follow-cta";

afterEach(cleanup);

describe("the header Follow button", () => {
  it("opens our Instagram profile in a new tab", () => {
    render(<FollowCta />);
    const link = screen.getByRole("link", { name: "Follow on Instagram" });
    expect(link).toHaveAttribute("href", "https://www.instagram.com/word.onthewater/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
  });

  it("shows the word Follow beside a decorative icon", () => {
    render(<FollowCta />);
    const link = screen.getByRole("link", { name: "Follow on Instagram" });
    expect(link).toHaveTextContent("Follow");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(link.className).toMatch(/min-h-11/);
    expect(link.className).toMatch(/\brounded-full\b/);
  });
});
