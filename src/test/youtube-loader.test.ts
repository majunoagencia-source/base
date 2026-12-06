import { afterEach, expect, it, vi } from "vitest";
afterEach(() => {
  vi.useRealTimers();
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  document
    .querySelectorAll('script[src="https://www.youtube.com/iframe_api"]')
    .forEach((node) => node.remove());
});
it("shares the official loader and recovers after a blocked script", async () => {
  vi.resetModules();
  const { loadYouTube } = await import("@/lib/youtube");
  const first = loadYouTube();
  const rejected = expect(first).rejects.toThrow("indisponível");
  expect(loadYouTube()).toBe(first);
  expect(
    document.querySelectorAll('script[src="https://www.youtube.com/iframe_api"]'),
  ).toHaveLength(1);
  document.querySelector("script")!.dispatchEvent(new Event("error"));
  await rejected;
  const next = loadYouTube();
  window.YT = { Player: class {} as never };
  window.onYouTubeIframeAPIReady!();
  await expect(next).resolves.toBe(window.YT);
});
it("expires an unanswered loader without leaving its global callback", async () => {
  vi.useFakeTimers();
  vi.resetModules();
  const { loadYouTube } = await import("@/lib/youtube");
  const pending = expect(loadYouTube()).rejects.toThrow("indisponível");
  await vi.advanceTimersByTimeAsync(15001);
  await pending;
  expect(window.onYouTubeIframeAPIReady).toBeUndefined();
  expect(document.querySelector('script[src="https://www.youtube.com/iframe_api"]')).toBeNull();
});
