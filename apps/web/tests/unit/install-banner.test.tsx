// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InstallHost } from "@/components/install/install-host";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) Chrome/140.0 Mobile Safari/537.36";
const title = "Add to Home Screen";

/** `installed` is opened from the home screen; `wide` is a desktop screen. */
function browser({ agent = IPHONE, installed = false, wide = false } = {}) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(agent);
  vi.stubGlobal("matchMedia", () => ({ matches: installed || wide }));
}

async function scroll() {
  Object.defineProperty(window, "scrollY", { value: 300, configurable: true });
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await vi.dynamicImportSettled();
  });
}

function installOffer(outcome: "accepted" | "dismissed") {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome }),
  });
  act(() => void window.dispatchEvent(event));
  return event;
}

beforeEach(() => {
  path = "/";
  localStorage.clear();
  sessionStorage.clear();
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the Add to Home Screen banner", () => {
  it("waits for some scrolling", async () => {
    browser();
    render(<InstallHost />);
    expect(screen.queryByText(title)).toBeNull();
    await scroll();
    expect(await screen.findByText(title)).toBeTruthy();
  });

  it("shows on a page that the browser reopens already scrolled down", async () => {
    browser();
    Object.defineProperty(window, "scrollY", { value: 300, configurable: true });
    render(<InstallHost />);
    await act(async () => {
      await new Promise((done) => requestAnimationFrame(done));
      await vi.dynamicImportSettled();
    });
    expect(await screen.findByText(title)).toBeTruthy();
  });

  it("shows the steps on an iPhone", async () => {
    browser();
    render(<InstallHost />);
    await scroll();
    fireEvent.click(await screen.findByRole("button", { name: "Show me how" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("stays away on Android until the browser offers to install", async () => {
    browser({ agent: ANDROID });
    render(<InstallHost />);
    await scroll();
    expect(screen.queryByText(title)).toBeNull();
    const offer = installOffer("accepted");
    expect(offer.defaultPrevented).toBe(true);
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: "Add" }));
    });
    expect(offer.prompt).toHaveBeenCalled();
    expect(screen.queryByText(title)).toBeNull();
    expect(localStorage.getItem("install-notice")).toBe("added");
  });

  it.each([
    ["opened from the home screen", { installed: true }],
    ["on a wide screen", { wide: true }],
    ["inside another app", { agent: `${IPHONE} Instagram 400` }],
  ])("is not shown %s", async (_, options) => {
    browser(options);
    render(<InstallHost />);
    await scroll();
    expect(screen.queryByText(title)).toBeNull();
  });

  it("is not shown on the instructions page", async () => {
    path = "/install";
    browser();
    render(<InstallHost />);
    await scroll();
    expect(screen.queryByText(title)).toBeNull();
  });

  it("closes for this visit and returns on the next", async () => {
    browser();
    render(<InstallHost />);
    await scroll();
    fireEvent.click(await screen.findByRole("button", { name: "Close" }));
    expect(screen.queryByText(title)).toBeNull();

    cleanup();
    render(<InstallHost />);
    await scroll();
    expect(screen.queryByText(title)).toBeNull();

    cleanup();
    sessionStorage.clear(); // A new visit.
    render(<InstallHost />);
    await scroll();
    expect(await screen.findByText(title)).toBeTruthy();
  });

  it("goes for good when the reader has added it", async () => {
    browser();
    render(<InstallHost />);
    await scroll();
    fireEvent.click(await screen.findByRole("button", { name: "I've already added it" }));
    expect(screen.queryByText(title)).toBeNull();
    expect(localStorage.getItem("install-notice")).toBe("added");
  });
});
