import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

const storageKey = "base-online-browser";
let fallbackKey: string | undefined;

/** Random, short-lived browser key. Never attach account or browsing data. */
export function browserPresenceKey(): string {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null") as {
      key?: string;
      expires?: number;
    } | null;
    if (
      stored?.key &&
      typeof stored.expires === "number" &&
      stored.expires > Date.now() &&
      /^[a-f0-9-]{36}$/u.test(stored.key)
    )
      return stored.key;
    const key = crypto.randomUUID();
    localStorage.setItem(storageKey, JSON.stringify({ key, expires: Date.now() + 86400000 }));
    return key;
  } catch {
    // Storage may be blocked in private browsing. Keep a key for this page only.
    return (fallbackKey ??= crypto.randomUUID());
  }
}

export function OnlineVisitors() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    let tracked = false;
    const client = getSupabase();
    const channel = client.channel("base-online-v1", {
      config: { presence: { key: browserPresenceKey() } },
    });
    const update = () => {
      if (active && tracked) setCount(Object.keys(channel.presenceState()).length);
    };
    const unknown = () => {
      tracked = false;
      if (active) setCount(null);
    };
    const track = async () => {
      try {
        const status = await channel.track({});
        if (!active) return;
        tracked = status === "ok";
        if (tracked) update();
        else unknown();
      } catch {
        unknown();
      }
    };
    channel.on("presence", { event: "sync" }, update).subscribe((status) => {
      if (!active) return;
      if (status === "SUBSCRIBED") void track();
      else unknown();
    });
    const hide = () => {
      unknown();
      void channel.untrack().catch(() => {});
    };
    const show = () => {
      void track();
    };
    window.addEventListener("offline", unknown);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      active = false;
      window.removeEventListener("offline", unknown);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      void client.removeChannel(channel).catch(() => {});
    };
  }, []);
  return (
    <details className="base-online" data-connected={count !== null}>
      <summary
        aria-label={
          count === null
            ? "Contador on-line indisponível"
            : count + (count === 1 ? " conexão on-line" : " conexões on-line")
        }
      >
        <span className="base-online-dot" aria-hidden="true" />
        <span>
          {count === null ? "On-line: —" : count + (count === 1 ? " conexão" : " conexões")}
        </span>
      </summary>
      <p>
        Estimativa de navegadores conectados agora, incluindo este. Abas do mesmo navegador contam
        uma vez quando o armazenamento está disponível. Não é um total de pessoas únicas ou visitas.
        A saída pode levar alguns segundos para atualizar. Usamos apenas um identificador aleatório
        temporário, sem nome ou e-mail.
        {count === null && " Sem conexão com o contador no momento."}
      </p>
    </details>
  );
}
