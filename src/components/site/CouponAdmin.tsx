import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";

const couponSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  percent_off: z.number(),
  plan_id: z.uuid(),
  billing_mode: z.enum(["test", "production"]),
  active: z.boolean(),
  expires_at: z.string(),
  max_uses: z.number(),
  used_count: z.number(),
  restricted_user_id: z.string().nullable(),
});
export function CouponAdmin({ userId }: { userId: string }) {
  const [coupons, setCoupons] = useState<Array<z.infer<typeof couponSchema>>>([]);
  const [plans, setPlans] = useState<Array<{ id: string; name: string }>>([]);
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState(98);
  const [planId, setPlanId] = useState("");
  const [mode, setMode] = useState<"test" | "production">("production");
  const [expires, setExpires] = useState("");
  const [maxUses, setMaxUses] = useState(1);
  const [restricted, setRestricted] = useState(true);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const [c, p] = await Promise.all([
      getSupabase().from("billing_coupons").select("*").order("created_at", { ascending: false }),
      getSupabase().from("plans").select("id,name").order("name"),
    ]);
    if (c.error || p.error) throw new Error("Não foi possível carregar cupons e planos.");
    setCoupons(z.array(couponSchema).parse(c.data));
    setPlans(z.array(z.object({ id: z.uuid(), name: z.string() })).parse(p.data));
  }, []);
  useEffect(() => {
    void load().catch((e: Error) => setMessage(e.message));
  }, [load]);
  return (
    <section className="academy-studio mt-8">
      <p className="eyebrow">Condições especiais</p>
      <h2 className="mt-2 text-3xl">Cupons de desconto</h2>
      <p className="mt-3 max-w-3xl">
        Desconto no valor da compra; em assinaturas, também nas renovações. Pix não renova.
        Desativar ou vencer o cupom impede novas utilizações; não altera assinaturas existentes.
      </p>
      <label className="mt-6 block">
        Editar cupom
        <select
          className="form-input"
          value={id}
          onChange={(e) => {
            const c = coupons.find((item) => item.id === e.target.value);
            setId(c?.id ?? "");
            setCode(c?.code ?? "");
            setPercent(c?.percent_off ?? 98);
            setPlanId(c?.plan_id ?? "");
            setMode(c?.billing_mode ?? "production");
            const date = c ? new Date(c.expires_at) : null;
            setExpires(
              date
                ? new Date(date.getTime() - date.getTimezoneOffset() * 60000)
                    .toISOString()
                    .slice(0, 16)
                : "",
            );
            setMaxUses(c?.max_uses ?? 1);
            setRestricted(c ? c.restricted_user_id === userId : true);
            setActive(c?.active ?? false);
            setMessage("");
          }}
        >
          <option value="">Novo cupom</option>
          {coupons.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.percent_off}% · {c.used_count}/{c.max_uses} reservas
            </option>
          ))}
        </select>
      </label>
      <form
        className="mt-5 grid gap-5 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          try {
            const selected = coupons.find((c) => c.id === id);
            if (selected?.restricted_user_id && selected.restricted_user_id !== userId)
              throw new Error(
                "Este cupom pertence a outra conta. Preserve a restrição pelo banco.",
              );
            const data = z
              .object({
                code: z.string().regex(/^[A-Z0-9_-]{3,40}$/),
                percent_off: z.number().int().min(1).max(99),
                plan_id: z.uuid(),
                billing_mode: z.enum(["test", "production"]),
                active: z.boolean(),
                expires_at: z.iso.datetime(),
                max_uses: z.number().int().min(1).max(100000),
                restricted_user_id: z.uuid().nullable(),
              })
              .parse({
                code: code.trim().toUpperCase(),
                percent_off: percent,
                plan_id: planId,
                billing_mode: mode,
                active,
                expires_at: new Date(expires).toISOString(),
                max_uses: maxUses,
                restricted_user_id: restricted ? userId : null,
              });
            const r = id
              ? await getSupabase().from("billing_coupons").update(data).eq("id", id)
              : await getSupabase().from("billing_coupons").insert(data);
            if (r.error)
              throw new Error(
                "Não foi possível salvar. Confira código duplicado, campos e permissões.",
              );
            await load();
            setMessage("Cupom salvo. Aplicar um cupom não realiza cobrança.");
          } catch (error) {
            setMessage(
              error instanceof z.ZodError || error instanceof RangeError
                ? "Confira código, percentual, plano e validade."
                : error instanceof Error
                  ? error.message
                  : "Não foi possível salvar.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Código
          <input
            required
            className="form-input"
            maxLength={40}
            pattern={"[A-Za-z0-9_\\-]{3,40}"}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </label>
        <label>
          Desconto (%)
          <input
            required
            type="number"
            min={1}
            max={99}
            step={1}
            className="form-input"
            value={percent}
            onChange={(e) => setPercent(Number(e.target.value))}
          />
        </label>
        <label>
          Plano
          <select
            required
            className="form-input"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
          >
            <option value="">Selecione</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ambiente
          <select
            className="form-input"
            value={mode}
            onChange={(e) => setMode(z.enum(["test", "production"]).parse(e.target.value))}
          >
            <option value="production">Produção — pagamentos reais</option>
            <option value="test">Teste</option>
          </select>
        </label>
        <label>
          Válido até (seu horário local)
          <input
            required
            type="datetime-local"
            className="form-input"
            value={expires}
            onChange={(e) => setExpires(e.target.value)}
          />
        </label>
        <label>
          Limite de utilizações
          <input
            required
            type="number"
            min={1}
            max={100000}
            step={1}
            className="form-input"
            value={maxUses}
            onChange={(e) => setMaxUses(Number(e.target.value))}
          />
        </label>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={restricted}
            onChange={(e) => setRestricted(e.target.checked)}
          />
          Limitar à minha conta BASE
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Cupom ativo
        </label>
        <p className="text-sm md:col-span-2">
          Cada checkout reservado consome um uso, mesmo sem pagamento. Tentativas inconclusivas
          precisam de conferência; o uso não é liberado automaticamente ao cancelar.
        </p>
        <button disabled={busy} className="editorial-button justify-self-start">
          {busy ? "Salvando…" : "Salvar cupom"}
        </button>
      </form>
      <p className="mt-4" role="status">
        {message}
      </p>
    </section>
  );
}
