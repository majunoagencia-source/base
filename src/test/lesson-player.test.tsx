import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LessonPlayer } from "@/components/academy/LessonPlayer";
afterEach(cleanup);
describe("BASE native lesson player", () => {
  it("restores position, seeks, changes speed and reports completion", () => {
    const progress = vi.fn();
    render(
      <LessonPlayer
        source={{ kind: "native", url: "https://example.com/aula.mp4" }}
        position={30}
        onProgress={progress}
        onRenew={vi.fn()}
      />,
    );
    const video = screen.getByLabelText("Player da videoaula");
    if (!(video instanceof HTMLVideoElement)) throw new Error("Missing video");
    Object.defineProperty(video, "duration", { value: 120, configurable: true });
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(30);
    fireEvent.click(screen.getByRole("button", { name: "Avançar 10 s" }));
    expect(video.currentTime).toBe(40);
    fireEvent.click(screen.getByRole("button", { name: "Voltar 10 s" }));
    expect(video.currentTime).toBe(30);
    fireEvent.change(screen.getByLabelText("Velocidade"), { target: { value: "1.5" } });
    expect(video.playbackRate).toBe(1.5);
    fireEvent.pause(video);
    expect(progress).toHaveBeenCalledWith(30, false);
    fireEvent.ended(video);
    expect(progress).toHaveBeenCalledWith(30, true);
  });
  it("offers a real retry action on expired or failed media", () => {
    const renew = vi.fn();
    render(
      <LessonPlayer
        source={{ kind: "native", url: "https://example.com/aula.mp4" }}
        position={0}
        onProgress={vi.fn()}
        onRenew={renew}
      />,
    );
    fireEvent.error(screen.getByLabelText("Player da videoaula"));
    fireEvent.click(screen.getByRole("button", { name: "renove o acesso ao vídeo" }));
    expect(renew).toHaveBeenCalledOnce();
  });
});
