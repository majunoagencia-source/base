import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { MemberAccess } from "./MemberAccess";

const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const paymentSchema = z.object({
  order_id: z.uuid(),
  state: z.string(),
  price_cents: z.number().int().min(100),
  expires_at: z.string(),
  period_end: z.string().nullable(),
  test_mode: z.boolean(),
  qr_code: z.string().max(10000).nullable(),
  qr_image: z
    .string()
    .max(524400)
    .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/)
    .nullable(),
});
type Payment = z.infer<typeof paymentSchema>;
type Source = { id: string; price_cents: number; coupon_code?: string | null | undefined };
const labels: Record<string, string> = {
  creating: "Em preparação",
  pending: "Aguardando Pix",
  in_process: "Em análise",
  authorized: "Em análise",
  approved: "Pagamento confirmado",
  rejected: "Recusado",
  cancelled: "Cancelado",
  refunded: "Estornado",
  charged_back: "Contestado",
  partially_refunded: "Estorno parcial",
  in_mediation: "Em análise",
};
async function invoke(path: string, body: Record<string, unknown>) {
  const result = await getSupabase().functions.invoke("base-billing/" + path, { body });
  if (result.error) {
    const context = (result.error as { context?: unknown }).context;
    if (context instanceof Response) {
      const details = z.object({ error: z.string() }).safeParse(await context.json());
      if (details.success) throw new Error(details.data.error);
    }
    throw new Error("Não foi possível consultar o Pix. Sua tentativa foi preservada.");
  }
  return result.data as unknown;
}
function parsePayment(data: unknown, testMode: boolean) {
  const parsed = paymentSchema.parse(data);
  if (parsed.test_mode !== testMode) throw new Error("O ambiente mudou. Atualize a página.");
  return parsed;
}
export function PixCheckout({
  planId,
  priceCents,
  enabled,
  testMode,
  validationOnly,
  source,
  onCreated,
}: {
  planId: string;
  priceCents: number;
  enabled: boolean;
  testMode: boolean;
  validationOnly: boolean;
  source?: Source | undefined;
  onCreated: () => void;
}) {
  const [code, setCode] = useState("");
  const [cpf, setCpf] = useState("");
  const [offer, setOffer] = useState<{ coupon_code: string; price_cents: number } | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  const amount = source?.price_cents ?? offer?.price_cents ?? priceCents;
  const appliedCode = source?.coupon_code ?? offer?.coupon_code ?? "";
  const canGenerate =
    enabled && !busy && (source || !code.trim() || offer) && (!validationOnly || !!appliedCode);
  return (
    <section className="checkout-pix" aria-label="Pagamento anual por Pix">
      <p className="eyebrow text-terracotta-strong">Pagamento único</p>
      <h3 className="mt-3 text-3xl">Pix · 12 meses de acesso</h3>
      <p className="mt-3">
        Sem renovação automática. Seus 12 meses começam na aprovação do pagamento.
      </p>
      <p className="checkout-total" aria-live="polite">
        {amount < priceCents && <s className="checkout-original">{money(priceCents)}</s>}
        {money(amount)} <span className="font-sans text-sm">uma única vez</span>
      </p>
      {(offer || source) && (
        <p className="checkout-discount" role="status">
          Cupom {appliedCode} aplicado · total a pagar {money(amount)}
        </p>
      )}
      {testMode && <p className="mt-3 text-sm">Ambiente de teste.</p>}
      {source ? (
        <p className="mt-4 text-sm">
          Desconto reservado no checkout encerrado. A troca não consome outro uso do cupom.
        </p>
      ) : (
        <form
          className="mt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const current = ++generation.current;
            setBusy(true);
            setMessage("");
            setOffer(null);
            try {
              const data = z
                .object({
                  plan_id: z.uuid(),
                  price_cents: z.number().int().min(100),
                  coupon_code: z.string(),
                  test_mode: z.boolean(),
                })
                .parse(
                  await invoke("quote", {
                    plan_id: planId,
                    coupon_code: code.trim().toUpperCase(),
                  }),
                );
              if (data.plan_id !== planId || data.test_mode !== testMode)
                throw new Error("Atualize a página antes de aplicar o cupom.");
              if (generation.current === current) setOffer(data);
            } catch (error) {
              if (generation.current === current)
                setMessage(
                  error instanceof z.ZodError
                    ? "Resposta do desconto inválida."
                    : error instanceof Error
                      ? error.message
                      : "Cupom indisponível.",
                );
            } finally {
              if (generation.current === current) setBusy(false);
            }
          }}
        >
          <label>
            Cupom para o Pix
            <input
              className="form-input"
              maxLength={40}
              disabled={busy}
              pattern={"[A-Za-z0-9_\\-]{3,40}"}
              value={code}
              onChange={(e) => {
                generation.current++;
                setBusy(false);
                setCode(e.target.value.toUpperCase());
                setOffer(null);
              }}
            />
          </label>
          <button
            type="submit"
            className="text-link mt-3"
            disabled={!enabled || busy || !code.trim()}
          >
            Aplicar desconto no Pix
          </button>
        </form>
      )}
      {validationOnly && !appliedCode && (
        <p className="mt-4 text-sm">A validação está restrita à conta autorizada e exige cupom.</p>
      )}
      {payment ? (
        <PixPayment key={payment.order_id} initial={payment} />
      ) : (
        <form
          className="mt-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!canGenerate) return;
            setBusy(true);
            setMessage("");
            try {
              const parsed = parsePayment(
                await invoke("pix-create", {
                  plan_id: planId,
                  coupon_code: appliedCode,
                  expected_price_cents: amount,
                  source_intent_id: source?.id ?? null,
                  cpf,
                }),
                testMode,
              );
              setPayment(parsed);
              onCreated();
            } catch (error) {
              setMessage(
                error instanceof z.ZodError
                  ? "Não foi possível confirmar os dados do Pix. Não gere outra compra antes de consultar seus pedidos."
                  : error instanceof Error
                    ? error.message
                    : "Não foi possível gerar o Pix.",
              );
            } finally {
              setCpf("");
              setBusy(false);
            }
          }}
        >
          <label>
            CPF do titular do pagamento
            <input
              required
              className="form-input"
              inputMode="numeric"
              autoComplete="off"
              maxLength={14}
              minLength={11}
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
            />
          </label>
          <p className="mt-3 text-sm">
            O CPF é enviado ao Mercado Pago para emitir o Pix. A BASE não armazena o número do
            documento.
          </p>
          <button className="editorial-button mt-4" disabled={!canGenerate}>
            {busy
              ? "Preparando Pix…"
              : enabled
                ? `Gerar Pix de ${money(amount)}`
                : "Pix em configuração"}
          </button>
        </form>
      )}
      <p role="status" className="mt-4">
        {message}
      </p>
    </section>
  );
}
export function PixPayment({ initial }: { initial: Payment }) {
  const { user } = useAuth();
  const [payment, setPayment] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const copyField = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    let live = true,
      attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function refresh() {
      if (!live || ++attempts > 60) return;
      if (document.visibilityState === "hidden") {
        timer = setTimeout(() => void refresh(), 5000);
        return;
      }
      setBusy(true);
      try {
        const next = parsePayment(
          await invoke("pix-status", { order_id: initial.order_id }),
          initial.test_mode,
        );
        if (!live) return;
        setPayment(next);
        setMessage("");
        if (
          ["creating", "pending", "in_process", "authorized", "in_mediation"].includes(next.state)
        )
          timer = setTimeout(() => void refresh(), 5000);
      } catch {
        if (live)
          setMessage(
            "A confirmação ainda não pôde ser consultada. Você pode atualizar novamente; não pague duas vezes.",
          );
      } finally {
        if (live) setBusy(false);
      }
    }
    if (["creating", "pending", "in_process", "authorized", "in_mediation"].includes(initial.state))
      timer = setTimeout(() => void refresh(), revision ? 0 : 5000);
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [initial.order_id, initial.test_mode, initial.state, revision]);
  const expired = Date.parse(payment.expires_at) <= Date.now();
  return (
    <div className="checkout-qr" aria-label="Seu pagamento Pix">
      <h3 className="text-2xl">
        {labels[payment.state] ?? "Em conferência"} · {money(payment.price_cents)}
      </h3>
      {payment.state === "approved" ? (
        <>
          <p className="mt-3">Pagamento confirmado. Seu acesso por 12 meses foi registrado.</p>
          {user && <MemberAccess userId={user.id} paymentReturn />}
        </>
      ) : (
        <>
          <p className="mt-3 text-sm">
            Vencimento do Pix: {new Date(payment.expires_at).toLocaleString("pt-BR")}. Pague uma
            única vez.
          </p>
          {expired && (
            <p className="mt-3">
              O prazo deste Pix terminou. Atualize o pagamento para conferir o estado no Mercado
              Pago.
            </p>
          )}
          {!expired && payment.qr_code && (
            <>
              {payment.qr_image && (
                <img
                  src={payment.qr_image}
                  alt="QR Code Pix para este pedido"
                  width={240}
                  height={240}
                  className="mt-4 max-w-full"
                />
              )}
              <label className="mt-4 block">
                Pix copia e cola
                <textarea
                  ref={copyField}
                  className="form-input break-all"
                  readOnly
                  value={payment.qr_code}
                />
              </label>
              <button
                type="button"
                className="editorial-button mt-4"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(payment.qr_code!);
                    setMessage("Código Pix copiado.");
                  } catch {
                    copyField.current?.focus();
                    copyField.current?.select();
                    setMessage("Selecione o código e copie manualmente.");
                  }
                }}
              >
                Copiar código Pix
              </button>
            </>
          )}
          {!payment.qr_code && ["creating", "pending"].includes(payment.state) && (
            <p className="mt-3">
              O código ainda está em conferência. Atualize este pedido antes de gerar outro.
            </p>
          )}
          <button
            type="button"
            className="text-link mt-4 block"
            disabled={busy}
            onClick={() => setRevision((r) => r + 1)}
          >
            {busy ? "Conferindo…" : "Atualizar pagamento"}
          </button>
        </>
      )}
      <p role="status" className="mt-3 text-sm">
        {message}
      </p>
    </div>
  );
}
const historySchema = z.array(
  z.object({ id: z.uuid(), name: z.string(), price_cents: z.number(), state: z.string() }),
);
export function PixHistory({ refresh }: { refresh: number }) {
  const [orders, setOrders] = useState<z.infer<typeof historySchema>>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const load = useCallback(async () => {
    const data = z
      .object({ orders: historySchema, test_mode: z.boolean() })
      .parse(await invoke("pix-history", {}));
    return data;
  }, []);
  useEffect(() => {
    let live = true;
    void load()
      .then((data) => {
        if (live) {
          setOrders(data.orders);
          setTestMode(data.test_mode);
          setMessage("");
        }
      })
      .catch(() => {
        if (live) setMessage("Não foi possível consultar seus pedidos Pix.");
      });
    return () => {
      live = false;
    };
  }, [load, refresh]);
  return (
    <section className="mt-10 border-t border-border pt-6">
      <h2 className="text-3xl">Meus pagamentos únicos por Pix</h2>
      {orders.map((order) => (
        <div className="mt-4 border border-border p-5" key={order.id}>
          <p>
            {order.name} · {money(order.price_cents)} · {labels[order.state] ?? "Em conferência"}
          </p>
          <button
            type="button"
            className="text-link mt-3"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMessage("");
              try {
                setPayment(
                  parsePayment(await invoke("pix-status", { order_id: order.id }), testMode),
                );
              } catch (error) {
                setMessage(
                  error instanceof z.ZodError
                    ? "Resposta de pagamento inválida."
                    : error instanceof Error
                      ? error.message
                      : "Não foi possível consultar.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            Ver Pix e conferir pagamento
          </button>
        </div>
      ))}
      {payment && <PixPayment key={payment.order_id} initial={payment} />}
      {!orders.length && !message && (
        <p className="mt-4">Nenhum pedido Pix registrado nesta conta.</p>
      )}
      <p role="status" className="mt-4">
        {message}
      </p>
    </section>
  );
}
