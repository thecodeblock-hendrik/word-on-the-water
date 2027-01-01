// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import PromptCard from "@/components/push/prompt-card";

const page = vi.hoisted(() => ({ path: "/", state: "off" as string | undefined }));
vi.mock("next/navigation", () => ({ usePathname: () => page.path }));
vi.mock("@/components/push/notify-control", async () => {
  const { useEffect } = await import("react");
  return {
    NotifyControl: (props: { onState: (state?: string) => void; aside: ReactNode }) => {
      const { onState, aside } = props;
      useEffect(() => onState(page.state), [onState]);
      return <div>{aside}</div>;
    },
  };
});

const card = () => render(<PromptCard publicKey="public" save={vi.fn()} remove={vi.fn()} />);
const shown = () => screen.queryByRole("complementary", { name: "Turn on notifications" });

beforeEach(() => {
  page.path = "/";
  page.state = "off";
  localStorage.clear();
});
afterEach(cleanup);

describe("PromptCard", () => {
  it("offers to turn notifications on", () => {
    card();
    expect(shown()).toBeVisible();
  });

  it.each(["on", "blocked", undefined])("is not shown while the state is %s", (state) => {
    page.state = state;
    card();
    expect(shown()).toBeNull();
  });

  it.each(["/notifications", "/studies/who-then-is-this/session-1"])("is not on %s", (path) => {
    page.path = path;
    card();
    expect(shown()).toBeNull();
  });

  it.each(["Not now", "Close"])("stays away after %s", async (name) => {
    card();
    await userEvent.click(screen.getByRole("button", { name }));
    expect(shown()).toBeNull();
    cleanup();
    card();
    expect(shown()).toBeNull();
  });
});
