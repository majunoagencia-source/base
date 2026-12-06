import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import {
  analyticsChoiceKey,
  analyticsExcludedKey,
  analyticsIdentity,
  analyticsPath,
  privacySignal,
  readAnalyticsChoice,
  setAnalyticsChoice,
  visitSource,
} from "@/lib/analytics";
import type { AnalyticsChoice } from "@/lib/analytics";
export function VisitAnalytics({ pathname }: { pathname: string }) {
  const { user, roles, loading, error } = useAuth();
  const [choice, setChoice] = useState<AnalyticsChoice>(null);
  const [loaded, setLoaded] = useState(false);
  const [preferences, setPreferences] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [excluded, setExcluded] = useState(false);
  const [notice, setNotice] = useState("");
  const sent = useRef("");
  const isStaff = roles.length > 0;
  useEffect(() => {
    const update = () => {
      setChoice(readAnalyticsChoice());
      setBlocked(privacySignal());
      try {
        setExcluded(localStorage.getItem(analyticsExcludedKey) === "1");
      } catch {
        setExcluded(true);
      }
      setLoaded(true);
    };
    update();
    window.addEventListener("storage", update);
    window.addEventListener("base-analytics-preference", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("base-analytics-preference", update);
    };
  }, []);
  useEffect(() => {
    if (!isStaff) return;
    try {
      localStorage.setItem(analyticsExcludedKey, "1");
      setExcluded(true);
    } catch {
      /* Staff are still excluded by role. */
    }
  }, [isStaff]);
  useEffect(() => {
    const path = analyticsPath(pathname);
    if (
      !path ||
      loading ||
      error ||
      !loaded ||
      choice !== "accepted" ||
      blocked ||
      isStaff ||
      excluded
    )
      return;
    // Defer to avoid counting StrictMode mounts, preloads or routes left immediately.
    const collect = () => {
      if (document.visibilityState === "hidden") return;
      try {
        const identity = analyticsIdentity(visitSource(document.referrer, window.location.search));
        if (!identity) return;
        const key = path + ":" + identity.session;
        if (sent.current === key) return;
        sent.current = key;
        void getSupabase()
          .functions.invoke("base-analytics", {
            body: { id: crypto.randomUUID(), ...identity, path, consent: true },
          })
          .catch(() => {});
      } catch {
        /* Statistics never block navigation. */
      }
    };
    let timer = setTimeout(collect, 800);
    const visible = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        timer = setTimeout(collect, 800);
      }
    };
    document.addEventListener("visibilitychange", visible);
    // Visiting a different page counts again even when returning to an earlier page.
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visible);
      sent.current = "";
    };
  }, [pathname, choice, loaded, blocked, isStaff, excluded, loading, error, user?.id]);
  const decide = (value: "accepted" | "declined") => {
    try {
      setAnalyticsChoice(value);
      setChoice(value);
      setPreferences(false);
      setNotice("");
      window.dispatchEvent(new Event("base-analytics-preference"));
    } catch {
      setNotice("Seu navegador bloqueou o armazenamento. Nenhuma estatística será enviada.");
    }
  };
  if (!loaded || loading || isStaff || excluded || !analyticsPath(pathname)) return null;
  return (
    <>
      {(choice === null || preferences) && (
        <aside className="base-privacy-panel" aria-label="Preferências de estatísticas">
          <div>
            <strong>Você escolhe como a BASE mede suas visitas.</strong>
            <p>
              Com sua permissão, usamos identificadores aleatórios para contar visitas e páginas
              acessadas por até 90 dias. Sem nome, e-mail ou uso publicitário.
            </p>
            <details>
              <summary>Como funciona</summary>
              <p>
                Medimos sessões após até 30 minutos de inatividade e a origem geral do acesso. Não
                guardamos a busca, parâmetros dos links ou IP bruto nesta base de estatísticas. Os
                relatórios são restritos à administração. Recusar mantém o portal funcionando; mudar
                para recusar interrompe novas medições e remove os identificadores deste navegador.
                Registros anteriores são eliminados em até 90 dias mais o intervalo da limpeza
                diária.
              </p>
            </details>
            {blocked && (
              <p>Respeitamos o sinal de privacidade do seu navegador: a coleta está desativada.</p>
            )}
            {notice && <p role="status">{notice}</p>}
          </div>
          <div className="base-privacy-actions">
            <button type="button" onClick={() => decide("declined")}>
              Recusar estatísticas
            </button>
            <button type="button" disabled={blocked} onClick={() => decide("accepted")}>
              Permitir estatísticas
            </button>
            {preferences && choice !== null && (
              <button type="button" onClick={() => setPreferences(false)}>
                Fechar
              </button>
            )}
          </div>
        </aside>
      )}
      {choice !== null && !preferences && (
        <button className="base-privacy-open" type="button" onClick={() => setPreferences(true)}>
          Privacidade
        </button>
      )}
    </>
  );
}
