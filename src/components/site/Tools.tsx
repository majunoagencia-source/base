import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { calculateTool, toolDefinitions } from "@/lib/calculators";
import type { ToolKey } from "@/lib/calculators";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";

export function Tools() {
  const { user } = useAuth();
  const [key, setKey] = useState<ToolKey>("hydration");
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [result, setResult] = useState<{
    value: number;
    first: number;
    second: number;
    key: ToolKey;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<
    Array<{ id: string; tool_slug: string; result: number; created_at: string }>
  >([]);
  const tool = toolDefinitions.find((t) => t.key === key)!;
  useEffect(() => {
    let active = true;
    setSaved([]);
    if (user) {
      void getSupabase()
        .from("tool_results")
        .select("id,tool_slug,result,created_at")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20)
        .then(({ data, error }) => {
          if (active) {
            if (error) {
              setMessage("Não foi possível consultar seus cálculos salvos.");
            } else {
              setSaved(
                z
                  .array(
                    z.object({
                      id: z.uuid(),
                      tool_slug: z.string(),
                      result: z.number(),
                      created_at: z.string(),
                    }),
                  )
                  .parse(data),
              );
            }
          }
        });
    }
    return () => {
      active = false;
    };
  }, [user]);
  return (
    <main className="editorial-wrap section-space">
      <p className="eyebrow text-terracotta-strong">A precisão também é um ingrediente</p>
      <h1 className="mt-3 text-5xl text-forest">Ferramentas BASE</h1>
      <p className="mt-5 max-w-3xl leading-relaxed text-muted-foreground">
        Cálculos transparentes para estudar, planejar e trabalhar. Use unidades compatíveis e
        confira os dados da sua preparação.
      </p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[.8fr_1.6fr]">
        <nav aria-label="Calculadoras">
          <ul className="divide-y divide-border">
            {toolDefinitions.map((t) => (
              <li key={t.key}>
                <button
                  type="button"
                  aria-pressed={key === t.key}
                  className="w-full py-4 text-left font-serif text-2xl aria-pressed:text-terracotta-strong"
                  onClick={() => {
                    setKey(t.key);
                    setResult(null);
                    setFirst("");
                    setSecond("");
                    setMessage("");
                  }}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section>
          <h2 className="text-3xl">{tool.name}</h2>
          <p className="mt-4 leading-relaxed">{tool.note}</p>
          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                const a = Number(first);
                const b = Number(second);
                setResult({ value: calculateTool(key, a, b), first: a, second: b, key });
                setMessage("");
              } catch (error) {
                setResult(null);
                setMessage(error instanceof Error ? error.message : "Não foi possível calcular.");
              }
            }}
          >
            <label className="block">
              {tool.first}
              <input
                required
                type="number"
                step="any"
                min={0}
                className="form-input"
                value={first}
                onChange={(e) => {
                  setFirst(e.target.value);
                  setResult(null);
                }}
              />
            </label>
            <label className="block">
              {tool.second}
              <input
                required
                type="number"
                step="any"
                min={0.000001}
                className="form-input"
                value={second}
                onChange={(e) => {
                  setSecond(e.target.value);
                  setResult(null);
                }}
              />
            </label>
            <button className="editorial-button">Calcular</button>
          </form>
          <p className="mt-5 text-sm text-muted-foreground">Fórmula: {tool.formula}</p>
          <div role="status" className="mt-6">
            {message}
            {result && (
              <>
                <p className="font-serif text-5xl text-forest">
                  {result.value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} {tool.unit}
                </p>
                <div className="mt-5 flex flex-wrap gap-5">
                  {user ? (
                    <button
                      type="button"
                      disabled={busy}
                      className="text-link"
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const { data, error } = await getSupabase()
                            .from("tool_results")
                            .insert({
                              owner_id: user.id,
                              tool_slug: result.key,
                              inputs: { first: result.first, second: result.second },
                              result: result.value,
                            })
                            .select("id,tool_slug,result,created_at")
                            .single();
                          if (error) {
                            setMessage("Não foi possível salvar o cálculo.");
                          } else {
                            setSaved((values) =>
                              [
                                z
                                  .object({
                                    id: z.uuid(),
                                    tool_slug: z.string(),
                                    result: z.number(),
                                    created_at: z.string(),
                                  })
                                  .parse(data),
                                ...values,
                              ].slice(0, 20),
                            );
                            setMessage("Cálculo salvo.");
                          }
                        } catch {
                          setMessage("Não foi possível salvar o cálculo. Tente novamente.");
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Salvar cálculo na conta
                    </button>
                  ) : (
                    <Link to="/conta" className="text-link">
                      Entre para salvar cálculos
                    </Link>
                  )}
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      window.print();
                    }}
                  >
                    Imprimir resultado
                  </button>
                </div>
              </>
            )}
          </div>
          <details className="mt-10 border-t border-border pt-5">
            <summary className="cursor-pointer">Referências e critérios</summary>
            <p className="mt-4 text-sm leading-relaxed">
              Porcentagem do padeiro:{" "}
              <a
                className="underline"
                href="https://www.kingarthurbaking.com/pro/reference/bakers-percentage"
                target="_blank"
                rel="noreferrer"
              >
                King Arthur Baking
              </a>
              . Precificação e custos:{" "}
              <a
                className="underline"
                href="https://meuatendimento.sebrae.com.br/sites/PortalSebrae/artigos/como-definir-o-preco-de-venda-de-um-produto-ou-servico%2Ccc9836627a963410VgnVCM1000003b74010aRCRD"
                target="_blank"
                rel="noreferrer"
              >
                Sebrae
              </a>
              . Os fatores são razões entre pesos medidos; densidade deve ser fornecida pelo
              usuário.
            </p>
          </details>
        </section>
      </div>
      {user && (
        <section className="mt-14 border-t border-border pt-7">
          <h2 className="text-3xl">Meus cálculos recentes</h2>
          {saved.length === 0 && <p className="mt-4">Nenhum cálculo salvo.</p>}
          <ul className="mt-5 divide-y divide-border">
            {saved.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-5 py-4">
                <p>
                  {toolDefinitions.find((t) => t.key === s.tool_slug)?.name ?? s.tool_slug}:{" "}
                  <strong>{s.result.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</strong>{" "}
                  · {new Date(s.created_at).toLocaleDateString("pt-BR")}
                </p>
                <button
                  type="button"
                  className="text-link"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const { error } = await getSupabase()
                      .from("tool_results")
                      .delete()
                      .eq("id", s.id)
                      .eq("owner_id", user.id);
                    if (error) {
                      setMessage("Não foi possível remover o cálculo.");
                    } else {
                      setSaved((v) => v.filter((i) => i.id !== s.id));
                    }
                    setBusy(false);
                  }}
                >
                  Remover cálculo
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
