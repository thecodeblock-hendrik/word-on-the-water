// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NoticeList } from "@/components/push/notice-list";
import type { Notice } from "@/lib/push/notices";

const readNotices = vi.hoisted(() => vi.fn());
vi.mock("@/lib/push/notices", () => ({ readNotices }));

const control = vi.hoisted(() => ({ on: false }));
vi.mock("@/components/push/notify-control", async () => {
  const { useEffect } = await import("react");
  return {
    NotifyControl: ({ onState }: { onState: (on: boolean) => void }) => {
      useEffect(() => onState(control.on), [onState]);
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
