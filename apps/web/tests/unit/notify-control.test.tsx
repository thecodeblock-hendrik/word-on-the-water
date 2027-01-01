// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotifyControl } from "@/components/push/notify-control";

const actions = { save: vi.fn(), remove: vi.fn() };

const QUESTION = /Would you like to hear from Word on the Water\?/;

const subscription = {
  endpoint: "https://push.test/abc",
  toJSON: () => ({ endpoint: "https://push.test/abc" }),
  unsubscribe: vi.fn(async () => {
    current = null;
    return true;
  }),
};

let current: typeof subscription | null;
let permission: NotificationPermission;
const pushManager = {
  getSubscription: vi.fn(async () => current),
  subscribe: vi.fn(async () => {
    permission = "granted";
    return (current = subscription);
  }),
};

function browser({
  agent = "Mozilla/5.0 (Linux; Android 14)",
  standalone = false,
  push = true,
} = {}) {
  vi.stubGlobal("navigator", {
    userAgent: agent,
    maxTouchPoints: 0,
    serviceWorker: { ready: Promise.resolve({ pushManager }) },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: standalone }));
  if (push) {
    vi.stubGlobal("PushManager", class {});
    vi.stubGlobal("Notification", {
      get permission() {
        return permission;
      },
    });
  }
}

beforeEach(() => {
  current = null;
  permission = "default";
  actions.save.mockReset().mockResolvedValue(true);
  actions.remove.mockReset().mockResolvedValue(undefined);
  pushManager.subscribe.mockClear();
  subscription.unsubscribe.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const control = () => render(<NotifyControl publicKey="public" {...actions} source="thank_you" />);
const button = (name: string) => screen.findByRole("button", { name });

describe("NotifyControl", () => {
  it("asks, and prompts nobody until they tap", async () => {
    browser();
    control();
    expect(await button("Turn on notifications")).toBeVisible();
    expect(screen.getByText(QUESTION)).toBeVisible();
    expect(pushManager.subscribe).not.toHaveBeenCalled();
  });

  it("turns notifications on and off", async () => {
    browser();
    control();
    await userEvent.click(await button("Turn on notifications"));
    expect(await screen.findByText("Notifications are on.")).toBeVisible();
    expect(pushManager.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: "public",
    });
    expect(actions.save).toHaveBeenCalledWith(subscription.toJSON(), "thank_you");

    await userEvent.click(await button("Turn off notifications"));
    expect(await button("Turn on notifications")).toBeVisible();
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(actions.remove).toHaveBeenCalledWith(subscription.endpoint);
  });

  it("tells the page how things stand", async () => {
    browser();
    const onState = vi.fn();
    render(<NotifyControl publicKey="public" {...actions} source="menu" onState={onState} />);
    await userEvent.click(await button("Turn on notifications"));
    await waitFor(() => expect(onState).toHaveBeenLastCalledWith("on"));
    expect(onState).toHaveBeenCalledWith("off");
  });

  it("puts what it is given beside the button", async () => {
    browser();
    render(
      <NotifyControl
        publicKey="public"
        {...actions}
        source="card"
        aside={<button>Not now</button>}
      />,
    );
    expect(await button("Not now")).toBeVisible();
  });

  it("can leave the question out once they are on", async () => {
    browser();
    render(<NotifyControl publicKey="public" {...actions} source="notifications" quietWhenOn />);
    expect(screen.queryByText(QUESTION)).toBeNull();
    await userEvent.click(await button("Turn on notifications"));
    expect(await screen.findByText("Notifications are on.")).toBeVisible();
    expect(screen.queryByText(QUESTION)).toBeNull();
    await userEvent.click(await button("Turn off notifications"));
    expect(await screen.findByText(QUESTION)).toBeVisible();
  });

  it("keeps two copies on one page in step", async () => {
    browser();
    render(
      <>
        <NotifyControl publicKey="public" {...actions} source="menu" />
        <NotifyControl publicKey="public" {...actions} source="devotional" />
      </>,
    );
    await waitFor(() => expect(screen.getAllByRole("button")).toHaveLength(2));
    await userEvent.click(screen.getAllByRole("button")[0]);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "Turn off notifications" })).toHaveLength(2),
    );
  });

  it("does not stay on when it could not be saved", async () => {
    browser();
    actions.save.mockResolvedValue(false);
    control();
    await userEvent.click(await button("Turn on notifications"));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work");
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(await button("Turn on notifications")).toBeVisible();
  });

  it("says how to re-enable after a refusal", async () => {
    browser();
    pushManager.subscribe.mockImplementationOnce(async () => {
      permission = "denied";
      throw new Error("denied");
    });
    control();
    await userEvent.click(await button("Turn on notifications"));
    expect(await screen.findByText(/Notifications are blocked/)).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("stays off, without an error, when the prompt is dismissed", async () => {
    browser();
    pushManager.subscribe.mockRejectedValueOnce(new Error("dismissed"));
    control();
    await userEvent.click(await button("Turn on notifications"));
    expect(await button("Turn on notifications")).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows how to install on an iPhone outside the installed app", async () => {
    browser({ agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", push: false });
    control();
    expect(await screen.findByText(/add Word on the Water to your Home Screen/)).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("link", { name: "Show me how" })).toHaveAttribute("href", "/install");
  });

  it("shows nothing where push is not supported", async () => {
    browser({ push: false });
    const { container } = control();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container).toBeEmptyDOMElement();
  });
});
