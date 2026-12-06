import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { YouTubeLessonPlayer } from "@/components/academy/YouTubeLessonPlayer";
import type { YouTubeEvents } from "@/lib/youtube";
const mocks = vi.hoisted(() => ({
  load: vi.fn(),
  events: null as YouTubeEvents | null,
  player: {
    playVideo: vi.fn(),
    pauseVideo: vi.fn(),
    seekTo: vi.fn(),
    getCurrentTime: vi.fn(() => 35),
    getDuration: vi.fn(() => 200),
    getPlayerState: vi.fn(() => 1),
    getAvailablePlaybackRates: vi.fn(() => [1, 1.5, 2]),
    setPlaybackRate: vi.fn(),
    isMuted: vi.fn(() => false),
    mute: vi.fn(),
    unMute: vi.fn(),
    destroy: vi.fn(),
  },
}));
vi.mock("@/lib/youtube", () => ({ loadYouTube: mocks.load }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});
const props = {
  url: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
  position: 25,
  onProgress: vi.fn(),
};
function sdk() {
  mocks.load.mockResolvedValue({
    Player: class {
      constructor(_el: unknown, { events }: { events: YouTubeEvents }) {
        mocks.events = events;
        return mocks.player;
      }
    },
  });
}
it("does not contact YouTube before loading and offers functional BASE controls", async () => {
  sdk();
  render(<YouTubeLessonPlayer {...props} />);
  expect(document.querySelector("iframe")).toBeNull();
  expect(mocks.load).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Carregar videoaula" }));
  await act(async () => {});
  const src = new URL(document.querySelector("iframe")!.src);
  expect(src.searchParams.get("controls")).toBe("0");
  expect(src.searchParams.get("origin")).toBe(window.location.origin);
  expect(src.searchParams.get("start")).toBe("25");
  await act(async () => {
    mocks.events!.onReady({ target: mocks.player });
  });
  fireEvent.click(screen.getByRole("button", { name: "Reproduzir" }));
  expect(mocks.player.playVideo).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Avançar 10 s" }));
  expect(mocks.player.seekTo).toHaveBeenLastCalledWith(35, true);
  fireEvent.change(screen.getByLabelText("Velocidade"), { target: { value: "1.5" } });
  expect(mocks.player.setPlaybackRate).toHaveBeenCalledWith(1.5);
  await act(async () => {
    mocks.events!.onStateChange({ data: 1, target: mocks.player });
    mocks.events!.onStateChange({ data: 2, target: mocks.player });
  });
  expect(props.onProgress).toHaveBeenCalledWith(35, false);
  await act(async () => {
    mocks.events!.onStateChange({ data: 0, target: mocks.player });
  });
  expect(props.onProgress).toHaveBeenCalledWith(35, true);
});
it("reports blocked embeds and offers original controls without fake progress", async () => {
  sdk();
  render(<YouTubeLessonPlayer {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Carregar videoaula" }));
  await act(async () => {});
  await act(async () => {
    mocks.events!.onError({ data: 150 });
  });
  expect(screen.getByRole("alert")).toHaveTextContent("incorporação bloqueada");
  fireEvent.click(screen.getByRole("button", { name: "Usar controles originais do YouTube" }));
  expect(new URL(document.querySelector("iframe")!.src).searchParams.get("controls")).toBe("1");
  expect(screen.queryByRole("button", { name: "Reproduzir" })).not.toBeInTheDocument();
  expect(mocks.player.destroy).toHaveBeenCalled();
});
it("offers recovery when the official SDK fails", async () => {
  mocks.load.mockRejectedValue(new Error("offline"));
  render(<YouTubeLessonPlayer {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Carregar videoaula" }));
  await act(async () => {});
  expect(screen.getByRole("alert")).toHaveTextContent("controles originais");
});
