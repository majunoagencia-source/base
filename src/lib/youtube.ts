export interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getAvailablePlaybackRates(): number[];
  setPlaybackRate(rate: number): void;
  isMuted(): boolean;
  mute(): void;
  unMute(): void;
  destroy(): void;
}
export interface YouTubeEvents {
  onReady(event: { target: YouTubePlayer }): void;
  onStateChange(event: { data: number; target: YouTubePlayer }): void;
  onError(event: { data: number }): void;
}
interface YouTubeAPI {
  Player: new (element: HTMLIFrameElement, options: { events: YouTubeEvents }) => YouTubePlayer;
}
declare global {
  interface Window {
    YT?: YouTubeAPI;
    onYouTubeIframeAPIReady?: () => void;
  }
}
let loading: Promise<YouTubeAPI> | undefined;
/** Official SDK only; no API key or access to iframe internals. */
export function loadYouTube(): Promise<YouTubeAPI> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (loading) return loading;
  loading = new Promise<YouTubeAPI>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    const finish = (success: boolean) => {
      clearTimeout(deadline);
      if (window.onYouTubeIframeAPIReady === ready) {
        if (previous) window.onYouTubeIframeAPIReady = previous;
        else delete window.onYouTubeIframeAPIReady;
      }
      script.onerror = null;
      if (success && window.YT?.Player) resolve(window.YT);
      else {
        script.remove();
        reject(new Error("YouTube indisponível"));
      }
    };
    const ready = () => {
      finish(true);
      previous?.();
    };
    const deadline = setTimeout(() => finish(false), 15000);
    script.onerror = () => finish(false);
    window.onYouTubeIframeAPIReady = ready;
    document.head.appendChild(script);
  }).catch((error) => {
    loading = undefined;
    throw error;
  });
  return loading;
}
