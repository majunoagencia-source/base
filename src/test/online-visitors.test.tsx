import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
const mock = vi.hoisted(() => ({
  sync: undefined as undefined | (() => void),
  status: undefined as undefined | ((status: string) => void),
  state: {} as Record<string, unknown[]>,
  track: vi.fn(async () => "ok"),
  untrack: vi.fn(async () => "ok"),
  remove: vi.fn(async () => "ok"),
}));
vi.mock("@/lib/supabase/client", () => ({
  getSupabase: () => ({
    channel: () => {
      const channel = {
        on: (_type: string, _filter: unknown, callback: () => void) => {
          mock.sync = callback;
          return channel;
        },
        subscribe: (callback: (status: string) => void) => {
          mock.status = callback;
          return channel;
        },
        presenceState: () => mock.state,
        track: mock.track,
        untrack: mock.untrack,
      };
      return channel;
    },
    removeChannel: mock.remove,
  }),
}));
import { browserPresenceKey, OnlineVisitors } from "@/components/site/OnlineVisitors";
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
  mock.state = {};
});
describe("Online browser presence", () => {
  it("reuses a temporary random browser key and replaces expired storage", () => {
    const key = browserPresenceKey();
    expect(browserPresenceKey()).toBe(key);
    localStorage.setItem("base-online-browser", JSON.stringify({ key, expires: 0 }));
    expect(browserPresenceKey()).not.toBe(key);
  });
  it("counts browser keys rather than tabs and removes stale totals on disconnect", async () => {
    const view = render(<OnlineVisitors />);
    expect(screen.getByText("On-line: —")).toBeTruthy();
    mock.state = { browserA: [{}, {}], browserB: [{}] };
    await act(async () => {
      mock.status?.("SUBSCRIBED");
    });
    expect(screen.getByText("2 conexões")).toBeTruthy();
    mock.state = { browserA: [{}] };
    act(() => mock.sync?.());
    expect(screen.getByText("1 conexão")).toBeTruthy();
    act(() => mock.status?.("CHANNEL_ERROR"));
    expect(screen.getByText("On-line: —")).toBeTruthy();
    view.unmount();
    expect(mock.remove).toHaveBeenCalledOnce();
  });
  it("does not invent a count when tracking fails", async () => {
    mock.track.mockResolvedValueOnce("error");
    render(<OnlineVisitors />);
    await act(async () => {
      mock.status?.("SUBSCRIBED");
    });
    expect(screen.getByText("On-line: —")).toBeTruthy();
  });
});
