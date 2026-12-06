import { useEffect, useRef, useState } from "react";
import { YouTubeLessonPlayer } from "./YouTubeLessonPlayer";
import { RotateCcw, RotateCw } from "lucide-react";
import type { VideoSource } from "@/lib/academy";
export function LessonPlayer({
  source,
  position,
  onProgress,
  onRenew,
}: {
  source: VideoSource;
  position: number;
  onProgress: (seconds: number, ended: boolean) => void;
  onRenew: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    setError(false);
    last.current = 0;
  }, [source.url]);
  if (source.kind === "embed" && new URL(source.url).hostname === "www.youtube-nocookie.com")
    return (
      <YouTubeLessonPlayer
        key={source.url}
        url={source.url}
        position={position}
        onProgress={onProgress}
      />
    );
  if (source.kind === "embed")
    return (
      <div className="academy-video">
        <iframe
          src={source.url}
          title="Videoaula"
          allow="fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
        <p className="academy-player-note">
          Use os controles do player. A retomada deste vídeo é gerenciada pelo provedor; marque a
          conclusão abaixo.
        </p>
      </div>
    );
  const save = (ended = false) => {
    const el = video.current;
    if (el) onProgress(Math.min(86400, Math.max(0, Math.floor(el.currentTime))), ended);
  };
  return (
    <div className="academy-video">
      <video
        ref={video}
        src={source.url}
        controls
        playsInline
        preload="metadata"
        aria-label="Player da videoaula"
        onLoadedMetadata={() => {
          const el = video.current;
          if (el && position > 0 && Number.isFinite(el.duration) && position < el.duration - 1)
            el.currentTime = position;
        }}
        onTimeUpdate={() => {
          if (Date.now() - last.current > 15000) {
            last.current = Date.now();
            save();
          }
        }}
        onPause={() => save()}
        onEnded={() => save(true)}
        onError={() => setError(true)}
      />
      <div className="academy-video-controls">
        <button
          type="button"
          onClick={() => {
            if (video.current)
              video.current.currentTime = Math.max(0, video.current.currentTime - 10);
          }}
        >
          <RotateCcw size={15} /> Voltar 10 s
        </button>
        <button
          type="button"
          onClick={() => {
            if (video.current)
              video.current.currentTime = Math.min(
                Number.isFinite(video.current.duration) ? video.current.duration : Infinity,
                video.current.currentTime + 10,
              );
          }}
        >
          <RotateCw size={15} /> Avançar 10 s
        </button>
        <label>
          Velocidade{" "}
          <select
            defaultValue="1"
            onChange={(event) => {
              if (video.current) video.current.playbackRate = Number(event.target.value);
            }}
          >
            {[0.75, 1, 1.25, 1.5, 2].map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-4">
          Não foi possível reproduzir. Confira sua conexão ou{" "}
          <button className="text-link" type="button" onClick={onRenew}>
            renove o acesso ao vídeo
          </button>
          .
        </p>
      )}
    </div>
  );
}
