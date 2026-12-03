import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import type { Recipe } from "@/content/types";
import { clockLabel, remainingSeconds } from "@/lib/kitchen";

const timerSchema = z.object({
  id: z.string(),
  label: z.string().max(80),
  deadline: z.number().nullable(),
  remaining: z.number().min(0).max(86_400),
});
const progressSchema = z.object({
  step: z.number().int().min(0),
  checked: z.record(z.string(), z.boolean()),
  timers: z.array(timerSchema).max(8),
});
type Progress = z.infer<typeof progressSchema>;
export function KitchenMode({ recipe }: { recipe: Recipe }) {
  const [progress, setProgress] = useState<Progress>({ step: 0, checked: {}, timers: [] });
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const [minutes, setMinutes] = useState(10);
  const [label, setLabel] = useState("");
  const [message, setMessage] = useState("");
  const [awake, setAwake] = useState(false);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const key = `base-kitchen-v1:${recipe.slug}`;
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const valid = progressSchema.safeParse(JSON.parse(raw));
        if (valid.success) {
          setProgress({ ...valid.data, step: Math.min(recipe.steps.length - 1, valid.data.step) });
        }
      }
    } catch {
      setMessage("O navegador não permitiu recuperar o progresso.");
    }
    setReady(true);
    setNow(Date.now());
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
      void wakeLock.current?.release();
    };
  }, [key, recipe.steps.length]);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(key, JSON.stringify(progress));
      } catch {
        setMessage("O navegador não permite salvar o progresso. Ele dura só nesta sessão.");
      }
    }
  }, [progress, ready, key]);
  async function toggleScreen() {
    try {
      if (awake) {
        await wakeLock.current?.release();
        setAwake(false);
        return;
      }
      if (!("wakeLock" in navigator)) {
        setMessage("Manter a tela ligada não é suportado neste navegador.");
        return;
      }
      wakeLock.current = await navigator.wakeLock.request("screen");
      wakeLock.current.addEventListener("release", () => {
        setAwake(false);
      });
      setAwake(true);
      setMessage("Tela mantida ligada enquanto esta aba estiver ativa.");
    } catch {
      setMessage("Não foi possível manter a tela ligada. Confira a configuração do aparelho.");
    }
  }
  const step = recipe.steps[progress.step];
  if (!ready) {
    return (
      <main className="editorial-wrap section-space" aria-busy="true">
        Recuperando seu preparo neste navegador…
      </main>
    );
  }
  return (
    <main className="editorial-wrap section-space">
      <div className="flex flex-wrap justify-between gap-5">
        <div>
          <p className="eyebrow text-terracotta-strong">Modo Cozinha BASE</p>
          <h1 className="mt-3 text-3xl md:text-5xl">{recipe.title}</h1>
        </div>
        <Link className="text-link self-start" to="/receitas/$slug" params={{ slug: recipe.slug }}>
          Voltar à receita
        </Link>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">
        Progresso salvo neste navegador, inclusive para visitantes. Cronômetros continuam pela hora
        registrada; o navegador pode suspender a aba. Confira sempre o preparo no equipamento.
      </p>
      <div className="mt-6 flex flex-wrap gap-5">
        <button
          type="button"
          aria-pressed={awake}
          className="editorial-button"
          onClick={() => void toggleScreen()}
        >
          {awake ? "Liberar bloqueio da tela" : "Manter tela ligada"}
        </button>
        <p role="status" className="self-center text-sm">
          {message}
        </p>
      </div>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Etapa atual">
          <p className="eyebrow">
            Etapa {progress.step + 1} de {recipe.steps.length}
          </p>
          <progress
            className="mt-4 h-2 w-full accent-forest"
            value={progress.step + 1}
            max={recipe.steps.length}
          >
            {progress.step + 1}/{recipe.steps.length}
          </progress>
          <p
            aria-live="polite"
            className="mt-8 min-h-48 font-serif text-3xl leading-relaxed md:text-4xl"
          >
            {step?.text}
          </p>
          <div className="mt-7 flex flex-wrap gap-5">
            <button
              type="button"
              className="editorial-button"
              disabled={progress.step === 0}
              onClick={() => {
                setProgress((p) => ({ ...p, step: p.step - 1 }));
              }}
            >
              Etapa anterior
            </button>
            <button
              type="button"
              className="editorial-button"
              disabled={progress.step >= recipe.steps.length - 1}
              onClick={() => {
                setProgress((p) => ({ ...p, step: p.step + 1 }));
              }}
            >
              Próxima etapa
            </button>
          </div>
          <h2 className="mt-10 text-3xl">Mise en place</h2>
          <ul className="mt-4 divide-y divide-border">
            {recipe.ingredients.map((i) => (
              <li key={i.id}>
                <label className="flex gap-4 py-4 text-lg">
                  <input
                    type="checkbox"
                    checked={progress.checked[i.id] ?? false}
                    onChange={(e) => {
                      setProgress((p) => ({
                        ...p,
                        checked: { ...p.checked, [i.id]: e.target.checked },
                      }));
                    }}
                  />
                  <span className={progress.checked[i.id] ? "line-through opacity-60" : ""}>
                    {i.name}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-3xl">Cronômetros</h2>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (progress.timers.length >= 8) {
                return;
              }
              const duration = Math.min(240, Math.max(1, minutes)) * 60;
              setNow(Date.now());
              setProgress((p) => ({
                ...p,
                timers: [
                  ...p.timers,
                  {
                    id: crypto.randomUUID(),
                    label: label.trim() || "Preparo",
                    deadline: Date.now() + duration * 1000,
                    remaining: duration,
                  },
                ],
              }));
              setLabel("");
            }}
          >
            <label className="block">
              Nome do preparo
              <input
                className="form-input"
                maxLength={80}
                value={label}
                onChange={(e) => {
                  setLabel(e.target.value);
                }}
              />
            </label>
            <label className="block">
              Minutos
              <input
                className="form-input"
                type="number"
                required
                min={1}
                max={240}
                value={minutes}
                onChange={(e) => {
                  setMinutes(Number(e.target.value));
                }}
              />
            </label>
            <button className="editorial-button" disabled={!ready || progress.timers.length >= 8}>
              Iniciar cronômetro
            </button>
          </form>
          <ul className="mt-8 space-y-6">
            {progress.timers.map((timer) => {
              const remaining =
                timer.deadline === null
                  ? timer.remaining
                  : remainingSeconds(timer.deadline, now || Date.now());
              return (
                <li key={timer.id} className="border border-border p-5">
                  <h3 className="text-2xl">{timer.label}</h3>
                  <p className="my-3 font-serif text-5xl tabular-nums">{clockLabel(remaining)}</p>
                  {remaining === 0 && (
                    <p role="status" className="text-terracotta-strong">
                      Tempo concluído. Confira o preparo.
                    </p>
                  )}
                  <div className="flex gap-5">
                    <button
                      className="text-link"
                      type="button"
                      disabled={remaining === 0}
                      onClick={() => {
                        setProgress((p) => ({
                          ...p,
                          timers: p.timers.map((t) =>
                            t.id === timer.id
                              ? {
                                  ...t,
                                  remaining,
                                  deadline:
                                    t.deadline === null ? Date.now() + remaining * 1000 : null,
                                }
                              : t,
                          ),
                        }));
                      }}
                    >
                      {timer.deadline === null ? "Retomar" : "Pausar"}
                    </button>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        setProgress((p) => ({
                          ...p,
                          timers: p.timers.filter((t) => t.id !== timer.id),
                        }));
                      }}
                    >
                      Remover
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}
