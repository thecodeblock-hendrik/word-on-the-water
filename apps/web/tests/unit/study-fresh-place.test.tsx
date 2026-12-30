// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FreshPlace } from "@/components/study/fresh-place";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const set = (value: string) => (document.cookie = `study-place-a-study=${value}; Path=/`);

beforeEach(() => {
  refresh.mockClear();
  document.cookie = "study-place-a-study=; Max-Age=0; Path=/";
});
afterEach(cleanup);

describe("a study page shown again from memory", () => {
  it("is drawn again when the place has moved on since", () => {
    set("session-02.conditions.1");
    render(<FreshPlace study="a-study" seen="session-02.read-it.1" />);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("is drawn again when a place has appeared since", () => {
    set("session-02.the-lineup.1");
    render(<FreshPlace study="a-study" />);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("is left alone while the place is the one it was drawn with", () => {
    render(<FreshPlace study="a-study" />);
    set("session-02.read-it.1");
    render(<FreshPlace study="a-study" seen="session-02.read-it.1" />);
    expect(refresh).not.toHaveBeenCalled();
  });
});
