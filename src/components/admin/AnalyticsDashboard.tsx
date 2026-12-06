import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
import { analyticsExcludedKey } from "@/lib/analytics";
const count = z.number().int().nonnegative();
const reportSchema = z.object({
  started_at: z.string(),
  generated_at: z.string(),
  days: z.number(),
  periods: z.array(z.object({ days: z.number(), visits: count, visitors: count, views: count })),
  daily: z.array(z.object({ day: z.string(), visits: count, views: count })),
  pages: z.array(z.object({ path: z.string(), views: count, visits: count })),
  sources: z.array(z.object({ source: z.string(), visits: count })),
});
type Report = z.infer<typeof reportSchema>;
const labels: Record<string, string> = {
  direct: "Direto / origem não informada",
  google: "Google",
  bing: "Bing",
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  other: "Outras origens",
};
export function AnalyticsDashboard() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [excluded, setExcluded] = useState(true);
  const [preferenceError, setPreferenceError] = useState("");
  useEffect(() => {
    try {
      localStorage.setItem(analyticsExcludedKey, "1");
      setExcluded(true);
    } catch {
      setPreferenceError(
        "Não foi possível salvar a exclusão neste navegador. Sua conta administrativa continua excluída.",
      );
    }
  }, []);
  const load = useCallback(
    async (signal: AbortSignal) => {
      const result = await getSupabase()
        .rpc("analytics_report", { p_days: days })
        .abortSignal(signal);
      if (result.error) throw new Error("Não foi possível consultar as visitas. Tente atualizar.");
      return reportSchema.parse(result.data);
    },
    [days],
  );
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setBusy(true);
    setError("");
    setReport(null);
    const timer = setTimeout(() => controller.abort(), 15000);
    void load(controller.signal)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch(() => {
        if (active) setError("Não foi possível consultar as visitas. Tente atualizar.");
      })
      .finally(() => {
        clearTimeout(timer);
        if (active) setBusy(false);
      });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [load, revision]);
  return (
    <section
      className="base-analytics-dashboard"
      id="estatisticas"
      aria-labelledby="analytics-title"
    >
      <header>
        <div>
          <p className="eyebrow">AUDIÊNCIA DA BASE</p>
          <h2 id="analytics-title">Visitas ao portal</h2>
        </div>
        <button
          type="button"
          className="editorial-button"
          disabled={busy}
          onClick={() => setRevision((n) => n + 1)}
        >
          {busy ? "Consultando…" : "Atualizar visitas"}
        </button>
      </header>
      <p>
        Visitas registradas com permissão, sem acessos administrativos. Horário de Brasília. Os
        totais não incluem o período anterior à instalação.
      </p>
      <div className="base-analytics-periods">
        {[1, 7, 30].map((n) => {
          const item = report?.periods.find((p) => p.days === n);
          return (
            <article key={n}>
              <h3>{n === 1 ? "Hoje" : n === 7 ? "Últimos 7 dias" : "Últimos 30 dias"}</h3>
              <strong>{item?.visits.toLocaleString("pt-BR") ?? "—"}</strong>
              <p>visitas (sessões)</p>
              <small>
                {item
                  ? item.visitors.toLocaleString("pt-BR") +
                    " navegadores estimados · " +
                    item.views.toLocaleString("pt-BR") +
                    " páginas vistas"
                  : "Aguardando consulta"}
              </small>
            </article>
          );
        })}
      </div>
      {error && <p role="alert">{error}</p>}
      <label>
        Detalhar período{" "}
        <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
          <option value="1">Hoje</option>
          <option value="7">Últimos 7 dias</option>
          <option value="30">Últimos 30 dias</option>
        </select>
      </label>
      {report && (
        <>
          <p className="base-analytics-note">
            Coleta instalada em{" "}
            {new Date(report.started_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
            . Atualizado às{" "}
            {new Date(report.generated_at).toLocaleTimeString("pt-BR", {
              timeZone: "America/Sao_Paulo",
            })}
            .
          </p>
          {report.periods.find((p) => p.days === days)?.views === 0 ? (
            <p className="base-analytics-empty">
              Nenhuma visita registrada neste período. Os dados começam a aparecer quando visitantes
              autorizam as estatísticas.
            </p>
          ) : (
            <>
              <div
                className="base-analytics-chart"
                role="img"
                aria-label="Gráfico de visitas diárias; valores completos na tabela abaixo"
              >
                {report.daily.map((day) => (
                  <div key={day.day} title={day.day + ": " + day.visits + " visitas"}>
                    <span
                      style={{
                        height:
                          Math.max(
                            2,
                            (day.visits / Math.max(1, ...report.daily.map((d) => d.visits))) * 100,
                          ) + "%",
                      }}
                    />
                    <small>{day.day.slice(8)}</small>
                  </div>
                ))}
              </div>
              <details>
                <summary>Ver números por dia</summary>
                <table>
                  <caption>Visitas diárias — horário de Brasília</caption>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Visitas</th>
                      <th>Páginas vistas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.daily.map((day) => (
                      <tr key={day.day}>
                        <td>{day.day.split("-").reverse().join("/")}</td>
                        <td>{day.visits}</td>
                        <td>{day.views}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
              <div className="base-analytics-tables">
                <table>
                  <caption>Páginas e cursos mais acessados</caption>
                  <thead>
                    <tr>
                      <th>Página</th>
                      <th>Visualizações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.pages.map((page) => (
                      <tr key={page.path}>
                        <td>
                          <a href={page.path} target="_blank" rel="noreferrer">
                            {page.path === "/" ? "Página inicial" : page.path}
                          </a>
                        </td>
                        <td>{page.views}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <table>
                  <caption>Origem das visitas</caption>
                  <thead>
                    <tr>
                      <th>Origem</th>
                      <th>Visitas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.sources.map((source) => (
                      <tr key={source.source}>
                        <td>{labels[source.source] ?? "Outras origens"}</td>
                        <td>{source.visits}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
      <details>
        <summary>O que os números significam</summary>
        <p>
          Uma visita agrupa páginas do mesmo navegador até 30 minutos de inatividade. Navegadores
          não representam pessoas únicas: dispositivos diferentes, exclusão de armazenamento e troca
          de identificador podem duplicar a estimativa. Recusas de consentimento, bloqueadores e
          robôs filtrados não entram nos totais. É uma estimativa sujeita a manipulação, não uma
          métrica de faturamento. Últimos 30 dias é uma janela móvel, não o mês do calendário.
          WhatsApp costuma aparecer como direto; use ?utm_source=whatsapp nos links de divulgação
          para identificá-lo.
        </p>
      </details>
      <label className="base-analytics-exclude">
        <input
          type="checkbox"
          checked={excluded}
          onChange={(event) => {
            try {
              localStorage.setItem(analyticsExcludedKey, event.target.checked ? "1" : "0");
              setExcluded(event.target.checked);
              setPreferenceError("");
              window.dispatchEvent(new Event("base-analytics-preference"));
            } catch {
              setPreferenceError("Não foi possível salvar a preferência.");
            }
          }}
        />{" "}
        Excluir este navegador mesmo após sair da conta administrativa
      </label>
      {preferenceError && <p role="status">{preferenceError}</p>}
    </section>
  );
}
