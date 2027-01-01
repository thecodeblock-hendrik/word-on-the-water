// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import MenuNotices from "@/components/push/menu-notices";

const readNotices = vi.hoisted(() => vi.fn());
vi.mock("@/lib/push/notices", () => ({ readNotices }));

afterEach(cleanup);

describe("MenuNotices", () => {
  it("links the page and says how many are unread", async () => {
    readNotices.mockResolvedValue([{ read: false }, { read: true }, { read: false }]);
    render(<MenuNotices onNavigate={vi.fn()} />);
    const link = await screen.findByRole("link", { name: "Notifications 2 unread" });
    expect(link).toHaveAttribute("href", "/notifications");
  });

  it("shows no number when all are read", async () => {
    readNotices.mockResolvedValue([{ read: true }]);
    const onNavigate = vi.fn();
    render(<MenuNotices onNavigate={onNavigate} />);
    const link = screen.getByRole("link", { name: "Notifications" });
    await userEvent.click(link);
    expect(onNavigate).toHaveBeenCalled();
    expect(link).toHaveTextContent(/^Notifications$/);
  });
});
