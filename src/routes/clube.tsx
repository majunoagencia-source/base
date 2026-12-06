import { PurchaseCheckout } from "@/components/site/PurchaseCheckout";
import "./checkout.css";
import { PixCheckout, PixHistory } from "@/components/site/PixCheckout";
import { MemberAccess } from "@/components/site/MemberAccess";
import { CouponCheckout } from "@/components/site/CouponCheckout";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { publicEditorialClient } from "@/lib/editorial";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/auth-context";
const planSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  interval: z.enum(["month", "year"]),
  price_cents: z.number().nullable(),
  benefits: z.array(z.string()),
});
export const Route = createFileRoute("/clube")({
  validateSearch: (search: Record<string, unknown>): { retorno?: "pagamento" | undefined } => ({
    retorno: search["retorno"] === "pagamento" ? ("pagamento" as const) : undefined,
  }),
  loader: async () => {
    const { data, error } = await publicEditorialClient()
      .from("plans")
      .select("*")
      .eq("active", true)
      .order("price_cents");
    if (error) {
      throw new Error("Planos indisponíveis.");
    }
    return z.array(planSchema).parse(data);
  },
  head: () => ({
    meta: [
      { title: "Clube BASE — Conhecimento que reúne" },
      {
        name: "description",
        content:
          "Assine o Clube BASE e tenha 12 meses de acesso aos conteúdos premium publicados. Compre com Pix ou cartão.",
      },
    ],
  }),
  errorComponent: () => (
    <main className="editorial-wrap section-space">
      <h1 className="text-4xl">Clube BASE</h1>
      <p className="mt-5">Não foi possível consultar os planos.</p>
    </main>
  ),
  component: ClubPage,
});
function ClubPage() {
  const plans = Route.useLoaderData();
  const { retorno } = Route.useSearch();
  const { user, loading: authLoading } = useAuth();
  const [subscriptions, setSubscriptions] = useState<
    Array<{ status: string; current_period_end: string }>
  >([]);
  const [message, setMessage] = useState("");
  const statusRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) statusRef.current?.focus();
  }, [message]);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);
  const userId = user?.id;
  const [testMode, setTestMode] = useState(true);
  const [checkoutEnabled, setCheckoutEnabled] = useState(false);
  const [validationOnly, setValidationOnly] = useState(false);
  const [validationAllowed, setValidationAllowed] = useState(true);
  const [pixEnabled, setPixEnabled] = useState(false);
  const [purchaseEnabled, setPurchaseEnabled] = useState(false);
  const [cardKey, setCardKey] = useState<string | null>(null);
  const [pixRevision, setPixRevision] = useState(0);
  const [switchToPixId, setSwitchToPixId] = useState("");
  const [revision, setRevision] = useState(0);
  const [returning, setReturning] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("base-payment-return") === "1") {
        setReturning(true);
        sessionStorage.removeItem("base-payment-return");
      }
    } catch {
      /* Optional marker for old provider return URLs. */
    }
  }, []);
  const [intents, setIntents] = useState<
    Array<{
      id: string;
      plan_id: string;
      name: string;
      state: string;
      price_cents: number;
      coupon_code?: string | null | undefined;
      pix_transfer_allowed?: boolean | undefined;
      created_at?: string | undefined;
    }>
  >([]);
  const [cancelId, setCancelId] = useState("");
  useEffect(() => {
    let active = true;
    setSubscriptions([]);
    setReady(false);
    setCheckFailed(false);
    setCheckoutEnabled(false);
    setTestMode(true);
    setIntents([]);
    setCancelId("");
    setMessage("");
    const deadline = setTimeout(() => {
      if (!active) return;
      active = false;
      setCheckFailed(true);
      setMessage("A conferência demorou mais que o esperado. Tente novamente com segurança.");
    }, 20000);
    {
      void (async () => {
        const status = await getSupabase().functions.invoke("base-billing/status", { body: {} });
        if (!active) return;
        if (status.error)
          throw new Error("Não foi possível consultar a disponibilidade de assinaturas.");
        const settings = z
          .object({
            configured: z.boolean(),
            test_mode: z.boolean(),
            checkout_enabled: z.boolean().default(false),
            validation_only: z.boolean().default(false),
            pix_enabled: z.boolean().default(false),
            purchase_enabled: z.boolean().default(false),
            card_enabled: z.boolean().default(false),
            public_key: z.string().nullable().default(null),
          })
          .parse(status.data);
        if (!settings.configured) {
          if (active) {
            setCheckFailed(true);
            setMessage("As assinaturas estão temporariamente indisponíveis.");
          }
          return;
        }
        if (active) {
          setPurchaseEnabled(settings.purchase_enabled);
          setCardKey(settings.card_enabled ? settings.public_key : null);
          setTestMode(settings.test_mode);
        }
        if (!userId) {
          if (active) setReady(true);
          return;
        }
        const history = await getSupabase().functions.invoke("base-billing/history", { body: {} });
        if (history.error)
          throw new Error(
            "Não foi possível consultar sua assinatura. Atualize a página ou entre novamente.",
          );
        const result = z
          .object({
            validation_allowed: z.boolean().default(true),
            intents: z.array(
              z.object({
                id: z.uuid(),
                plan_id: z.uuid(),
                coupon_code: z.string().nullable().optional(),
                pix_transfer_allowed: z.boolean().default(false),
                created_at: z.string().optional(),
                name: z.string(),
                state: z.string(),
                price_cents: z.number(),
              }),
            ),
            test_mode: z.boolean(),
          })
          .parse(history.data);
        if (active) {
          if (result.test_mode !== settings.test_mode)
            throw new Error("Ambiente de cobrança alterado. Atualize a página.");
          setTestMode(settings.test_mode);
          setValidationAllowed(result.validation_allowed);
          setCheckoutEnabled(settings.checkout_enabled && result.validation_allowed);
          setValidationOnly(settings.validation_only);
          setPixEnabled(settings.pix_enabled && result.validation_allowed);
          setIntents(result.intents);
          setReady(true);
        }
      })()
        .catch(() => {
          if (active) {
            setCheckFailed(true);
            setMessage("Não foi possível consultar a cobrança. Tente novamente.");
          }
        })
        .finally(() => clearTimeout(deadline));
      if (userId)
        void getSupabase()
          .from("subscriptions")
          .select("status,current_period_end")
          .eq("user_id", userId)
          .order("updated_at", { ascending: false })
          .then(({ data, error }) => {
            if (active) {
              if (error) {
                setMessage("Não foi possível consultar sua assinatura.");
              } else {
                setSubscriptions(
                  z
                    .array(z.object({ status: z.string(), current_period_end: z.string() }))
                    .parse(data),
                );
              }
            }
          });
    }
    return () => {
      active = false;
      clearTimeout(deadline);
    };
  }, [userId, revision]);
  async function billing(
    path: "checkout" | "cancel",
    body: Record<string, string | number | boolean>,
  ) {
    setBusy(true);
    setMessage("");
    try {
      const result = await getSupabase().functions.invoke("base-billing/" + path, { body });
      if (result.error) {
        const context = (result.error as { context?: unknown }).context;
        if (context instanceof Response) {
          const detail = z.object({ error: z.string() }).safeParse(await context.json());
          if (detail.success) {
            throw new Error(detail.data.error);
          }
        }
        throw new Error("O serviço de pagamento não está disponível.");
      }
      if (path === "checkout") {
        const data = z.object({ url: z.url(), test_mode: z.boolean() }).parse(result.data);
        if (data.test_mode !== testMode)
          throw new Error("Ambiente alterado. Atualize a página antes de continuar.");
        const target = new URL(data.url);
        if (
          target.protocol !== "https:" ||
          target.hostname !== "www.mercadopago.com.br" ||
          target.port ||
          target.username ||
          target.password ||
          target.pathname !== "/subscriptions/checkout"
        ) {
          throw new Error("Endereço de pagamento inválido.");
        }
        try {
          sessionStorage.setItem("base-payment-return", "1");
        } catch {
          /* URL marker covers newly created subscriptions. */
        }
        window.location.assign(target.href);
      } else {
        const cancellation = z
          .object({ cancelled: z.literal(true), test_mode: z.boolean() })
          .parse(result.data);
        if (cancellation.test_mode !== testMode)
          throw new Error("Ambiente alterado. Atualize a página.");
        setCancelId("");
        setSwitchToPixId("");
        setRevision((value) => value + 1);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir a operação.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editorial-wrap section-space base-checkout">
      <header className="checkout-intro">
        <p className="eyebrow">O conhecimento transforma a cozinha</p>
        <h1>
          Seu próximo passo
          <br />
          <em>começa na BASE.</em>
        </h1>
        <p className="mt-5 max-w-2xl leading-relaxed">
          Uma assinatura para ampliar o acesso ao conhecimento. Confira os planos disponíveis e
          acompanhe sua assinatura por aqui.
        </p>
        <p className="mt-5 border-l-2 border-terracotta pl-4 text-sm">
          Os valores e a periodicidade aparecem antes da contratação. O acesso premium é liberado
          somente após a confirmação do pagamento.
        </p>
        <Link to="/conta" className="text-link mt-5 inline-block">
          Ir para Meu espaço
        </Link>
      </header>
      <p ref={statusRef} tabIndex={-1} role="status" className="mt-5">
        {message}
      </p>
      {user && (retorno === "pagamento" || returning) && (
        <MemberAccess userId={user.id} paymentReturn />
      )}
      {user && (
        <aside className="checkout-identity">
          <span className="checkout-step">01</span>
          <div>
            <strong>Você está conectado</strong>
            <p>{user.email}</p>
          </div>
          <Link to="/conta">Meu espaço e conta</Link>
        </aside>
      )}
      {user && ready && !validationAllowed && (
        <div className="checkout-notice" role="status">
          <strong>Compras em validação restrita.</strong>
          <p>
            Esta conta gratuita está ativa, mas ainda não foi autorizada para a compra de validação.
            O cupom não pode ser transferido para outra conta. Nenhum valor foi cobrado.
          </p>
        </div>
      )}
      {!user && !authLoading && (
        <p className="mt-5">
          Para assinar, entre ou crie sua conta. Depois do pagamento confirmado, seu acesso ficará
          disponível em Meu espaço.
        </p>
      )}
      {user &&
        intents
          .filter((intent) => intent.state === "pending")
          .map((intent) => (
            <section
              key={intent.id}
              className="checkout-reserved"
              aria-label="Continuar pagamento pendente"
            >
              <p className="eyebrow text-terracotta-strong">Sua assinatura já foi preparada</p>
              <h2 className="mt-3 text-3xl">
                Continue por{" "}
                {(intent.price_cents / 100).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </h2>
              <p className="mt-4">
                O desconto já está reservado nesta assinatura. Você não precisa reaplicar o cupom
                nem iniciar outra compra.
              </p>
              {purchaseEnabled && (
                <div className="checkout-notice">
                  <p>
                    Para usar Pix ou cartão dentro da BASE, encerre esta tentativa recorrente
                    pendente e aplique o novo cupom de validação no checkout.
                  </p>
                  <button
                    type="button"
                    className="text-link mt-3"
                    disabled={busy || !ready}
                    onClick={() => {
                      setCancelId(intent.id);
                      document
                        .getElementById("minha-assinatura")
                        ?.scrollIntoView({ block: "start" });
                    }}
                  >
                    Escolher o checkout da BASE
                  </button>
                </div>
              )}
              <button
                type="button"
                className="editorial-button mt-5"
                disabled={busy || !ready || !checkoutEnabled}
                onClick={() =>
                  void billing("checkout", {
                    plan_id: intent.plan_id,
                    coupon_code: intent.coupon_code ?? "",
                    expected_price_cents: intent.price_cents,
                  })
                }
              >
                {busy ? "Preparando pagamento…" : "Continuar pagamento no Mercado Pago"}
              </button>
              {pixEnabled &&
                !purchaseEnabled &&
                (switchToPixId === intent.id ? (
                  <div
                    className="mt-5 border-t border-border pt-4"
                    role="group"
                    aria-label="Confirmar troca para Pix"
                  >
                    <p>
                      A assinatura recorrente ainda não autorizada será encerrada. O desconto
                      reservado será transferido para um pagamento único por Pix, sem renovação
                      automática. Isso não realiza o pagamento.
                    </p>
                    <button
                      type="button"
                      className="editorial-button mt-4"
                      disabled={busy}
                      onClick={() =>
                        void billing("cancel", {
                          intent_id: intent.id,
                          confirm: true,
                          switch_to_pix: true,
                        })
                      }
                    >
                      Encerrar checkout recorrente e escolher Pix
                    </button>
                    <button
                      type="button"
                      className="text-link ml-4"
                      disabled={busy}
                      onClick={() => setSwitchToPixId("")}
                    >
                      Voltar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-link mt-4 block"
                    disabled={busy}
                    onClick={() => setSwitchToPixId(intent.id)}
                  >
                    Prefiro pagamento único por Pix
                  </button>
                ))}
            </section>
          ))}
      {plans.length > 0 ? (
        <div className="checkout-plans">
          {plans.map((plan) => (
            <section key={plan.id} className="checkout-plan">
              <div className="checkout-plan-label">
                <span>CLUBE BASE</span>
                <span>{plan.interval === "year" ? "12 MESES DE ACESSO" : "ACESSO MENSAL"}</span>
              </div>
              <h2 className="text-3xl">{plan.name}</h2>
              {!user && !authLoading && !purchaseEnabled && (
                <p className="checkout-catalog-price">
                  {plan.price_cents === null
                    ? "Preço em configuração"
                    : (plan.price_cents / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                  <span className="font-sans text-sm">
                    {" "}
                    / {plan.interval === "month" ? "mês" : "ano"}
                  </span>
                </p>
              )}
              <p className="mt-3 text-sm">
                {plan.interval === "year"
                  ? "Escolha pagamento único por Pix ou assinatura com renovação automática anual."
                  : "Assinatura com renovação automática mensal, até o cancelamento."}
              </p>
              <ul className="my-6 space-y-3">
                {plan.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {checkFailed ? (
                <div className="checkout-notice" role="alert">
                  <p>
                    Não foi possível concluir a conferência. Nenhuma nova cobrança foi iniciada.
                  </p>
                  <button
                    type="button"
                    className="editorial-button mt-4"
                    onClick={() => setRevision((value) => value + 1)}
                  >
                    Tentar conferir novamente
                  </button>
                </div>
              ) : authLoading || (user && !ready) ? (
                <p className="checkout-notice" role="status">
                  Conferindo sua conta e o valor da compra…
                </p>
              ) : user &&
                intents.some(
                  (intent) => intent.plan_id === plan.id && intent.state !== "cancelled",
                ) ? (
                <p className="mt-5">
                  Você já possui uma tentativa para este plano. Use a continuação acima ou consulte
                  Minha assinatura abaixo.
                </p>
              ) : user ? (
                <>
                  {plan.interval === "year" && purchaseEnabled ? (
                    <PurchaseCheckout
                      planId={plan.id}
                      priceCents={plan.price_cents ?? 0}
                      enabled={ready && purchaseEnabled && validationAllowed}
                      cardKey={cardKey}
                      testMode={testMode}
                    />
                  ) : (
                    plan.interval === "year" && (
                      <PixCheckout
                        key={
                          user.id +
                          plan.id +
                          (intents.find(
                            (i) =>
                              i.plan_id === plan.id &&
                              i.state === "cancelled" &&
                              i.pix_transfer_allowed &&
                              Date.parse(i.created_at ?? "") > Date.now() - 86400000,
                          )?.id ?? "new")
                        }
                        planId={plan.id}
                        priceCents={plan.price_cents ?? 0}
                        enabled={ready && pixEnabled && !!plan.price_cents}
                        testMode={testMode}
                        validationOnly={validationOnly}
                        source={intents.find(
                          (i) =>
                            i.plan_id === plan.id &&
                            i.state === "cancelled" &&
                            i.pix_transfer_allowed &&
                            Date.parse(i.created_at ?? "") > Date.now() - 86400000,
                        )}
                        onCreated={() => setPixRevision((r) => r + 1)}
                      />
                    )
                  )}
                  <details className="mt-6 border-t border-border pt-4">
                    <summary className="cursor-pointer font-semibold">
                      Prefiro assinatura com renovação automática
                    </summary>
                    <p className="mt-4 text-sm">
                      Renovação automática a cada {plan.interval === "year" ? "12 meses" : "mês"},
                      até o cancelamento. Este checkout não oferece Pix.
                    </p>
                    <CouponCheckout
                      planId={plan.id}
                      interval={plan.interval}
                      testMode={testMode}
                      enabled={ready && checkoutEnabled && !!plan.price_cents}
                      busy={busy}
                      validationOnly={validationOnly}
                      checkout={(body) => void billing("checkout", body)}
                    />
                  </details>
                </>
              ) : (
                <div className="checkout-signin">
                  {purchaseEnabled && plan.interval === "year" && (
                    <PurchaseCheckout
                      planId={plan.id}
                      priceCents={plan.price_cents ?? 0}
                      enabled={ready && purchaseEnabled}
                      cardKey={cardKey}
                      testMode={testMode}
                    />
                  )}
                  <p>Já tem conta? Entre para continuar sua compra.</p>
                  <Link to="/conta" search={{ next: "clube" }} className="editorial-button">
                    Entrar e continuar
                  </Link>
                  <p className="mt-4 text-sm">
                    {purchaseEnabled
                      ? "Seu acesso é enviado por e-mail após a aprovação do pagamento. Você também pode criar uma conta gratuita, sem assinar."
                      : "Você pode criar uma conta gratuita, sem assinar."}
                  </p>
                  <Link to="/conta" className="text-link">
                    Conhecer a conta gratuita
                  </Link>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <p className="mt-9 bg-cream p-8">
          Os planos e preços ainda estão em configuração. Nenhum checkout está aberto.
        </p>
      )}
      {user && <PixHistory key={user.id} refresh={pixRevision} />}
      {user && (
        <section id="minha-assinatura" className="mt-12 border-t border-border pt-7">
          <h2 className="text-3xl">Minha assinatura</h2>
          {ready && testMode && (
            <p className="mt-4 text-sm">
              Ambiente de testes restrito à conta autorizada. Nenhum pagamento real está habilitado.
            </p>
          )}
          {intents.map((intent) => (
            <div key={intent.id} className="mt-5 border border-border p-5">
              <p>
                {intent.name} ·{" "}
                {(
                  {
                    creating: "Criação em verificação",
                    pending: "Aguardando autorização",
                    authorized: "Autorizada pelo provedor",
                    paused: "Pausada",
                    cancelled: "Cancelada",
                  } as Record<string, string>
                )[intent.state] ?? intent.state}
              </p>
              <p className="mt-2 text-sm">
                {(intent.price_cents / 100).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}{" "}
                {testMode ? "· teste" : "· cobrança recorrente"}
              </p>
              {intent.state === "pending" && (
                <button
                  type="button"
                  className="editorial-button mt-4"
                  disabled={busy || !ready || !checkoutEnabled}
                  onClick={() =>
                    void billing("checkout", {
                      plan_id: intent.plan_id,
                      coupon_code: intent.coupon_code ?? "",
                      expected_price_cents: intent.price_cents,
                    })
                  }
                >
                  {busy ? "Preparando pagamento…" : "Continuar pagamento desta assinatura"}
                </button>
              )}
              {intent.state === "creating" && (
                <p className="mt-3 text-sm">
                  A tentativa precisa de verificação pela administração. Não repita o checkout.
                </p>
              )}
              {!["creating", "cancelled"].includes(intent.state) &&
                (cancelId === intent.id ? (
                  <div className="mt-4" role="group" aria-label="Confirmar cancelamento">
                    <p>
                      {intent.state === "pending"
                        ? "Encerrar esta tentativa de assinatura recorrente? Depois você poderá escolher Pix ou cartão no novo checkout. Isso não realiza uma nova compra."
                        : "Confirmar o cancelamento desta assinatura? O acesso vinculado será encerrado."}
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      className="editorial-button mt-3"
                      onClick={() =>
                        void billing("cancel", {
                          intent_id: intent.id,
                          confirm: true,
                          pending_only: intent.state === "pending",
                        })
                      }
                    >
                      Confirmar cancelamento
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="ml-4 underline"
                      onClick={() => {
                        setCancelId("");
                      }}
                    >
                      Voltar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    className="mt-4 underline"
                    onClick={() => {
                      setCancelId(intent.id);
                    }}
                  >
                    Cancelar assinatura
                  </button>
                ))}
            </div>
          ))}
          {subscriptions.length > 0 ? (
            <ul className="mt-5">
              {subscriptions.map((s, i) => (
                <li key={i}>
                  {s.status} · período até{" "}
                  {new Date(s.current_period_end).getFullYear() > 1970
                    ? new Date(s.current_period_end).toLocaleDateString("pt-BR")
                    : "sem período pago"}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5">Nenhum pagamento de assinatura foi confirmado ainda.</p>
          )}
        </section>
      )}
    </main>
  );
}
