// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NoticeList } from "@/components/push/notice-list";
import type { Notice } from "@/lib/push/notices";

const store = vi.hoisted(() => ({
  readNotices: vi.fn(),
  markNotice: vi.fn(),
  markAllRead: vi.fn(),
  deleteNotice: vi.fn(),
  deleteAll: vi.fn(),
  pathOf: () => "/series",
}));
vi.mock("@/lib/push/notices", () => store);
const { readNotices } = store;

const control = vi.hoisted(() => ({ on: false }));
vi.mock("@/components/push/notify-control", async () => {
  const { useEffect } = await import("react");
  return {
    NotifyControl: ({ onState }: { onState: (state: string) => void }) => {
      useEffect(() => onState(control.on ? "on" : "off"), [onState]);
      return <p>the control</p>;
    },
  };
});

const notice = (id: string, read = false): Notice => ({
  id,
  title: `Title ${id}`,
  body: `Body ${id}`,
  at: new Date(2027, 0, 1, 12).getTime(),
  read,
});

const list = () => render(<NoticeList publicKey="public" save={vi.fn()} remove={vi.fn()} />);

beforeEach(() => {
  control.on = false;
  readNotices.mockReset().mockResolvedValue([]);
});
afterEach(cleanup);

describe("NoticeList", () => {
  it("says there is nothing yet, and offers the control", async () => {
    list();
    expect(await screen.findByText("Nothing here yet.")).toBeVisible();
    expect(screen.getByText("the control")).toBeVisible();
  });

  it("says new ones will show here once they are on", async () => {
    control.on = true;
    list();
    expect(
      await screen.findByText("Nothing here yet. New notifications will show here."),
    ).toBeVisible();
  });

  it("lists each with its title, message and date, unread ones marked", async () => {
    readNotices.mockResolvedValue([notice("two"), notice("one", true)]);
    list();
    const [first, second] = await screen.findAllByRole("listitem");
    for (const text of ["Title two", "Body two", "Fri 1 Jan", "Unread"]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    expect(within(second).queryByText("Unread")).toBeNull();
    expect(screen.queryByText(/Nothing here yet/)).toBeNull();
  });

  it("reads again when the reader comes back to the page", async () => {
    list();
    await screen.findByText("Nothing here yet.");
    readNotices.mockResolvedValue([notice("new")]);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(await screen.findByText("Title new")).toBeVisible();
  });

  it("is empty where the browser will not keep a list", async () => {
    readNotices.mockRejectedValue(new Error("SecurityError"));
    list();
    expect(await screen.findByText("Nothing here yet.")).toBeVisible();
  });
});

describe("managing the list", () => {
  const button = (name: string) => screen.findByRole("button", { name });

  beforeEach(() => {
    readNotices.mockResolvedValue([notice("one")]);
  });

  it("links each to its page, and marks it read on the way", async () => {
    store.markNotice.mockResolvedValue([notice("one", true)]);
    list();
    const link = await screen.findByRole("link", { name: /Title one/ });
    expect(link).toHaveAttribute("href", "/series");
    await userEvent.click(link);
    expect(store.markNotice).toHaveBeenCalledWith("one", true);
  });

  it("marks one read and unread", async () => {
    store.markNotice
      .mockResolvedValueOnce([notice("one", true)])
      .mockResolvedValueOnce([notice("one")]);
    list();
    await userEvent.click(await button("Mark as read"));
    expect(store.markNotice).toHaveBeenLastCalledWith("one", true);
    await userEvent.click(await button("Mark as unread"));
    expect(store.markNotice).toHaveBeenLastCalledWith("one", false);
    expect(await button("Mark as read")).toBeVisible();
  });

  it("marks them all read", async () => {
    store.markAllRead.mockResolvedValue([notice("one", true)]);
    list();
    await userEvent.click(await button("Mark all as read"));
    expect(await button("Mark as unread")).toBeVisible();
  });

  it("deletes one", async () => {
    store.deleteNotice.mockResolvedValue([]);
    list();
    await userEvent.click(await button("Delete"));
    expect(store.deleteNotice).toHaveBeenCalledWith("one");
    expect(await screen.findByText("Nothing here yet.")).toBeVisible();
  });

  it("asks before deleting them all", async () => {
    store.deleteAll.mockResolvedValue([]);
    list();
    await userEvent.click(await button("Delete all"));
    const dialog = screen.getByRole("alertdialog", { name: "Delete all notifications?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep them" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(store.deleteAll).not.toHaveBeenCalled();

    await userEvent.click(await button("Delete all"));
    await userEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete all" }),
    );
    expect(await screen.findByText("Nothing here yet.")).toBeVisible();
  });
});
