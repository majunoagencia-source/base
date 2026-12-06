import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";
import { loadYouTube } from "@/lib/youtube";
import type { YouTubePlayer } from "@/lib/youtube";
function clock(value: number) {
  const seconds = Math.max(0, Math.floor(value || 0));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
export function YouTubeLessonPlayer({
  url,
  position,
  onProgress,
}: {
  url: string;
  position: number;
  onProgress: (seconds: number, ended: boolean) => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const callback = useRef(onProgress);
  callback.current = onProgress;
  const initial = useRef(position);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rates, setRates] = useState<number[]>([1]);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const source = new URL(url);
  source.searchParams.set("controls", fallback ? "1" : "0");
  source.searchParams.set("enablejsapi", "1");
  source.searchParams.set("playsinline", "1");
  source.searchParams.set("hl", "pt-BR");
  source.searchParams.set("rel", "0");
  source.searchParams.set("iv_load_policy", "3");
  if (origin) source.searchParams.set("origin", origin);
  if (initial.current > 0)
    source.searchParams.set("start", String(Math.min(86400, Math.floor(initial.current))));
  useEffect(() => {
    if (!started || !origin || fallback) return;
    const iframe = document.createElement("iframe");
    iframe.src = source.href;
    iframe.title = "Videoaula no YouTube";
    iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    mount.current?.appendChild(iframe);
    let active = true;
    let instance: YouTubePlayer | null = null;
    let hasPlayed = false;
    let lastSave = 0;
    const save = (ended = false) => {
      if (!instance || !hasPlayed) return;
      const seconds = instance.getCurrentTime();
      if (Number.isFinite(seconds))
        callback.current(Math.min(86400, Math.max(0, Math.floor(seconds))), ended);
    };
    const deadline = setTimeout(() => {
      if (active)
        setError("O player demorou para carregar. Você pode tentar os controles originais abaixo.");
    }, 20000);
    void loadYouTube()
      .then((api) => {
        if (!active) return;
        instance = new api.Player(iframe, {
          events: {
            onReady: ({ target }) => {
              if (!active) return;
              clearTimeout(deadline);
              player.current = target;
              const length = target.getDuration();
              setDuration(Number.isFinite(length) ? length : 0);
              setRates(
                target.getAvailablePlaybackRates().length
                  ? target.getAvailablePlaybackRates()
                  : [1],
              );
              if (initial.current > 0 && (length <= 0 || initial.current < length - 1)) {
                setCurrent(initial.current);
              }
              setReady(true);
              setError("");
            },
            onStateChange: ({ data, target }) => {
              if (!active) return;
              if (data === 1) hasPlayed = true;
              setPlaying(data === 1);
              const length = target.getDuration();
              if (Number.isFinite(length)) setDuration(length);
              if (data === 2 || data === 0) save(data === 0);
            },
            onError: ({ data }) => {
              if (!active) return;
              clearTimeout(deadline);
              setReady(false);
              setPlaying(false);
              setError(
                [100, 101, 150].includes(data)
                  ? "Vídeo indisponível ou com incorporação bloqueada. O professor precisa revisar a visibilidade e a permissão no YouTube Studio."
                  : "Não foi possível carregar o YouTube. Confira a conexão e tente novamente.",
              );
            },
          },
        });
      })
      .catch(() => {
        if (active)
          setError(
            "Não foi possível carregar os controles da BASE. Tente os controles originais do YouTube.",
          );
      });
    const timer = setInterval(() => {
      if (!active || !player.current) return;
      const seconds = player.current.getCurrentTime();
      if (Number.isFinite(seconds)) setCurrent(seconds);
      if (player.current.getPlayerState() === 1 && Date.now() - lastSave >= 15000) {
        lastSave = Date.now();
        save();
      }
    }, 1000);
    const leaving = () => {
      if (document.visibilityState === "hidden") save();
    };
    document.addEventListener("visibilitychange", leaving);
    return () => {
      active = false;
      clearTimeout(deadline);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", leaving);
      // Classroom saves progress while mounted; do not update a departed lesson.
      player.current = null;
      instance?.destroy();
      iframe.remove();
    };
  }, [started, origin, fallback]);
  const seek = (seconds: number) => {
    if (!ready || !player.current) return;
    const next = Math.max(0, Math.min(duration || 86400, seconds));
    player.current.seekTo(next, true);
    setCurrent(next);
    callback.current(Math.floor(next), false);
  };
  return (
    <div ref={shell} className="academy-video base-youtube">
      <div className="base-youtube-heading">
        <span>
          BASE <small>ACADEMIA</small>
        </span>
        <span>VIDEOAULA · YOUTUBE</span>
      </div>
      {!started ? (
        <div className="base-youtube-cover">
          <span className="eyebrow">Seu próximo conhecimento</span>
          <h2>A cozinha também se aprende no olhar.</h2>
          <button type="button" className="editorial-button" onClick={() => setStarted(true)}>
            <Play size={20} /> Carregar videoaula
          </button>
          <p>O vídeo será carregado do YouTube ao continuar.</p>
        </div>
      ) : (
        <>
          {fallback ? (
            <iframe
              src={source.href}
              title="Videoaula no YouTube"
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <div ref={mount} className="base-youtube-frame" />
          )}
          {!fallback && (
            <>
              <div className="base-youtube-timeline">
                <span>{clock(current)}</span>
                <input
                  aria-label="Posição da videoaula"
                  type="range"
                  min="0"
                  max={duration || 1}
                  step="1"
                  value={Math.min(current, duration || 1)}
                  disabled={!ready || !duration}
                  onChange={(event) => seek(Number(event.target.value))}
                />
                <span>{clock(duration)}</span>
              </div>
              <div className="academy-video-controls">
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() =>
                    playing ? player.current?.pauseVideo() : player.current?.playVideo()
                  }
                >
                  {playing ? <Pause size={18} /> : <Play size={18} />}
                  {playing ? "Pausar" : "Reproduzir"}
                </button>
                <button type="button" disabled={!ready} onClick={() => seek(current - 10)}>
                  <RotateCcw size={16} /> Voltar 10 s
                </button>
                <button type="button" disabled={!ready} onClick={() => seek(current + 10)}>
                  <RotateCw size={16} /> Avançar 10 s
                </button>
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    const p = player.current;
                    if (!p) return;
                    if (p.isMuted()) {
                      p.unMute();
                      setMuted(false);
                    } else {
                      p.mute();
                      setMuted(true);
                    }
                  }}
                >
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  {muted ? "Ativar som" : "Silenciar"}
                </button>
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    if (!shell.current?.requestFullscreen) {
                      setError(
                        "Use a tecla F com o vídeo em foco ou os controles originais para tela cheia neste navegador.",
                      );
                      return;
                    }
                    void shell.current
                      .requestFullscreen()
                      .catch(() =>
                        setError(
                          "Não foi possível abrir tela cheia neste navegador. Use os controles originais do YouTube.",
                        ),
                      );
                  }}
                >
                  Tela cheia
                </button>
                <label>
                  Velocidade{" "}
                  <select
                    value={rate}
                    disabled={!ready}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      player.current?.setPlaybackRate(value);
                      setRate(value);
                    }}
                  >
                    {rates.map((value) => (
                      <option key={value} value={value}>
                        {value}×
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}
          {!ready && !fallback && !error && (
            <p className="academy-player-note" role="status">
              Preparando sua videoaula…
            </p>
          )}
          {error && !fallback && (
            <p className="academy-player-note" role="alert">
              {error}
            </p>
          )}
          {!fallback && (
            <button
              type="button"
              className="academy-player-note underline"
              onClick={() => setFallback(true)}
            >
              Usar controles originais do YouTube
            </button>
          )}
          {fallback && (
            <p className="academy-player-note">
              Use os controles do YouTube. Neste modo, marque a conclusão da aula abaixo; a BASE não
              registra automaticamente o ponto do vídeo.
            </p>
          )}
        </>
      )}
    </div>
  );
}
