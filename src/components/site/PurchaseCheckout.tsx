import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
import { CardPayment } from "./CardPayment";
const money = (n: number) =>
  (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const receiptSchema = z.object({
  order_id: z.uuid(),
  receipt_token: z.string().regex(/^[a-f0-9]{64}$/),
  email: z.email(),
});
const statusSchema = z.object({
  order_id: z.uuid(),
  state: z.string(),
  price_cents: z.number().int().min(100),
  expires_at: z.string(),
  period_end: z.string().nullable(),
  qr_code: z.string().max(10000).nullable(),
  qr_image: z
    .string()
    .max(524400)
    .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/)
    .nullable(),
  test_mode: z.boolean(),
  access_email_sent: z.boolean().optional(),
});
type Receipt = z.infer<typeof receiptSchema>;
class PurchaseRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
async function invoke(route: string, body: Record<string, unknown>) {
  const { data, error } = await getSupabase().functions.invoke("base-billing/" + route, { body });
  if (error) {
    const context = (error as { context?: unknown }).context;
    if (context instanceof Response) {
      const parsed = z.object({ error: z.string() }).safeParse(await context.json());
      if (parsed.success) throw new PurchaseRequestError(parsed.data.error, context.status);
    }
    throw new Error(
      "Não foi possível consultar a compra. Não pague novamente antes de conferir o pedido.",
    );
  }
  return data as unknown;
}
const storageKey = "base-purchase-receipt-v1";
export function PurchaseCheckout({
  planId,
  priceCents,
  enabled,
  cardKey,
  testMode,
}: {
  planId: string;
  priceCents: number;
  enabled: boolean;
  cardKey: string | null;
  testMode: boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [coupon, setCoupon] = useState("");
  const [offer, setOffer] = useState<{
    price_cents: number;
    base_price_cents: number;
    coupon_code: string | null;
  } | null>(null);
  const [method, setMethod] = useState<"pix" | "card">("pix");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [payment, setPayment] = useState<z.infer<typeof statusSchema> | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const running = useRef(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) setReceipt(receiptSchema.parse(JSON.parse(saved)));
    } catch {
      setMessage(
        "Não foi possível recuperar o comprovante desta janela. Se já pagou, entre com o e-mail usado na compra; não pague outra vez.",
      );
    }
  }, []);
  useEffect(() => {
    if (message) feedback.current?.focus();
  }, [message]);
  const refresh = useCallback(async () => {
    if (!receipt) return null;
    const next = statusSchema.parse(await invoke("purchase-status", receipt));
    if (next.test_mode !== testMode || next.order_id !== receipt.order_id)
      throw new Error("Ambiente ou pedido alterado. Atualize a página.");
    setPayment(next);
    return next;
  }, [receipt, testMode]);
  useEffect(() => {
    if (!receipt) return;
    let live = true;
    let count = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function poll() {
      if (!live || ++count > 60) return;
      try {
        const next = await refresh();
        if (
          live &&
          next &&
          ["creating", "pending", "in_process", "authorized", "in_mediation"].includes(next.state)
        )
          timer = setTimeout(() => void poll(), 5000);
      } catch {
        if (live)
          setMessage(
            "A confirmação não pôde ser consultada. Atualize este pedido antes de fazer outro pagamento.",
          );
      }
    }
    void poll();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [refresh, receipt, revision]);
  async function pay(card?: {
    token: string;
    payment_method_id: string;
    issuer_id?: string | undefined;
    installments: 1;
  }) {
    if (!offer || !enabled || running.current) return;
    running.current = true;
    setBusy(true);
    setMessage("");
    let current: Receipt | null = null;
    try {
      if (
        !z.email().safeParse(email.trim()).success ||
        email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()
      )
        throw new Error("Confira o e-mail e a confirmação.");
      current = receipt ?? {
        order_id: crypto.randomUUID(),
        receipt_token: [...crypto.getRandomValues(new Uint8Array(32))]
          .map((x) => x.toString(16).padStart(2, "0"))
          .join(""),
        email: email.trim().toLowerCase(),
      };
      // Keep a receipt before POST so a lost response never causes an untracked retry. No CPF/card token is stored.
      sessionStorage.setItem(storageKey, JSON.stringify(current));
      const result = statusSchema.parse(
        await invoke("purchase-create", {
          ...current,
          name: name.trim(),
          plan_id: planId,
          coupon_code: offer.coupon_code ?? "",
          expected_price_cents: offer.price_cents,
          cpf,
          payment_method: method,
          ...(card ? { card } : {}),
        }),
      );
      if (result.order_id !== current.order_id || result.test_mode !== testMode)
        throw new Error("Resposta de compra incompatível. Consulte seu pedido.");
      setReceipt(current);
      setPayment(result);
    } catch (error) {
      if (current) {
        if (
          error instanceof PurchaseRequestError &&
          [400, 403, 409, 429, 503].includes(error.status)
        )
          sessionStorage.removeItem(storageKey);
        else setReceipt(current);
      }
      setMessage(
        error instanceof z.ZodError
          ? "Resposta de compra inválida. Consulte o pedido antes de pagar novamente."
          : error instanceof Error
            ? error.message
            : "Não foi possível preparar a compra.",
      );
      throw error;
    } finally {
      setCpf("");
      running.current = false;
      setBusy(false);
    }
  }
  if (receipt)
    return (
      <section className="checkout-pix" aria-label="Acompanhar minha compra">
        <p className="eyebrow">Seu pedido está preservado</p>
        <h3 className="mt-3 text-3xl">
          {payment?.state === "approved" ? "Pagamento confirmado" : "Acompanhe seu pagamento"}
        </h3>
        <p className="mt-3">
          E-mail do acesso: <strong>{receipt.email}</strong>
        </p>
        {payment && <p className="checkout-total">{money(payment.price_cents)}</p>}
        {payment?.state === "approved" ? (
          <>
            <p>
              Seu acesso por 12 meses foi vinculado ao e-mail da compra. Abra a mensagem da BASE
              para confirmar sua identidade e entrar. Se já tinha conta, use seu acesso habitual.
            </p>
            <button
              className="editorial-button mt-5"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const sent = z
                    .object({ sent: z.boolean() })
                    .parse(await invoke("purchase-access", receipt));
                  setMessage(
                    sent.sent
                      ? "Link de acesso solicitado. Confira sua caixa de entrada e Spam."
                      : "Aguarde um minuto após o último envio. Se o e-mail não chegar, avise a equipe BASE.",
                  );
                } catch {
                  setMessage(
                    "Não foi possível enviar o link agora. Seu pagamento e acesso continuam registrados.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              Reenviar link de acesso
            </button>
            <Link to="/conta" className="text-link mt-5 block">
              Entrar no meu espaço
            </Link>
          </>
        ) : (
          <>
            {payment?.qr_code && Date.parse(payment.expires_at) > Date.now() && (
              <div className="checkout-qr">
                {payment.qr_image && (
                  <img
                    src={payment.qr_image}
                    width={240}
                    height={240}
                    alt="QR Code Pix do seu pedido"
                  />
                )}
                <label>
                  Pix copia e cola
                  <textarea readOnly className="form-input" value={payment.qr_code} />
                </label>
                <button
                  className="editorial-button mt-4"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(payment.qr_code!);
                      setMessage("Código Pix copiado.");
                    } catch {
                      setMessage("Selecione o código acima e copie manualmente.");
                    }
                  }}
                >
                  Copiar código Pix
                </button>
                <p className="mt-4 text-sm">
                  Válido até {new Date(payment.expires_at).toLocaleString("pt-BR")}. Pague uma única
                  vez.
                </p>
              </div>
            )}
            <p className="mt-4">
              {payment &&
              ["rejected", "cancelled", "refunded", "charged_back", "partially_refunded"].includes(
                payment.state,
              )
                ? "Este pagamento foi recusado, cancelado ou estornado. Nenhum acesso ativo é concedido por este comprovante."
                : "O acesso é liberado após a confirmação do Mercado Pago. Não faça um segundo pagamento enquanto o pedido estiver em conferência."}
            </p>
            <button className="text-link mt-5" onClick={() => setRevision((x) => x + 1)}>
              Atualizar pedido
            </button>
          </>
        )}
        <p ref={feedback} tabIndex={-1} role="status" className="mt-4">
          {message}
        </p>
      </section>
    );
  return (
    <section className="checkout-pix" aria-label="Comprar sem cadastro prévio">
      <p className="eyebrow">01 · Seus dados</p>
      <h3 className="mt-3 text-3xl">Compre agora. Seu acesso vem depois.</h3>
      <p className="mt-3">
        Não precisa criar senha antes de comprar. Com o pagamento aprovado, criamos sua conta ou
        vinculamos o acesso à conta que você já tem, e enviamos o link de entrada.
      </p>
      <form
        className="mt-6 space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          setMessage("");
          setOffer(null);
          try {
            if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase())
              throw new Error("Os e-mails precisam ser iguais.");
            const result = z
              .object({
                plan_id: z.uuid(),
                price_cents: z.number().int().min(100),
                base_price_cents: z.number().int().positive(),
                coupon_code: z.string().nullable(),
                test_mode: z.boolean(),
              })
              .parse(
                await invoke("purchase-quote", {
                  name,
                  email: email.trim().toLowerCase(),
                  plan_id: planId,
                  coupon_code: coupon,
                }),
              );
            if (result.plan_id !== planId || result.test_mode !== testMode)
              throw new Error("Plano alterado. Atualize a página.");
            setOffer(result);
          } catch (error) {
            setMessage(
              error instanceof Error ? error.message : "Não foi possível conferir o valor.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={!enabled || busy} className="space-y-5">
          <label>
            Seu nome
            <input
              required
              autoComplete="name"
              className="form-input"
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setOffer(null);
              }}
            />
          </label>
          <label>
            E-mail para receber o acesso
            <input
              required
              type="email"
              autoComplete="email"
              className="form-input"
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setOffer(null);
              }}
            />
          </label>
          <label>
            Confirme seu e-mail
            <input
              required
              type="email"
              autoComplete="off"
              className="form-input"
              maxLength={254}
              value={confirmEmail}
              onChange={(e) => {
                setConfirmEmail(e.target.value);
                setOffer(null);
              }}
            />
          </label>
          <label>
            Cupom de desconto <span className="font-normal">(opcional)</span>
            <input
              autoComplete="off"
              className="form-input"
              maxLength={40}
              value={coupon}
              onChange={(e) => {
                setCoupon(e.target.value.toUpperCase());
                setOffer(null);
              }}
            />
          </label>
          <button className="editorial-button" disabled={!enabled || busy}>
            {busy ? "Conferindo…" : "Conferir desconto e continuar"}
          </button>
        </fieldset>
      </form>
      <div className="checkout-total" aria-live="polite">
        {offer && offer.price_cents < offer.base_price_cents && (
          <s className="checkout-original">{money(offer.base_price_cents)}</s>
        )}
        {money(offer?.price_cents ?? priceCents)}
        <span className="font-sans text-sm"> · pagamento único</span>
      </div>
      {offer?.coupon_code && (
        <p className="checkout-discount">
          {offer.coupon_code} aplicado · total {money(offer.price_cents)}
        </p>
      )}
      {offer && (
        <section className="mt-7">
          <p className="eyebrow">02 · Pagamento na BASE</p>
          <p className="my-4 text-sm">12 meses a partir da aprovação. Sem renovação automática.</p>
          <div className="flex flex-wrap gap-3" role="group" aria-label="Forma de pagamento">
            <button
              className="editorial-button"
              aria-pressed={method === "pix"}
              disabled={busy}
              onClick={() => setMethod("pix")}
            >
              Pix
            </button>
            <button
              className="editorial-button"
              aria-pressed={method === "card"}
              disabled={busy || !cardKey}
              onClick={() => setMethod("card")}
            >
              {cardKey ? "Cartão de crédito" : "Cartão em configuração"}
            </button>
          </div>
          <label className="mt-5">
            CPF do titular
            <input
              required
              inputMode="numeric"
              className="form-input"
              minLength={11}
              maxLength={14}
              autoComplete="off"
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
            />
          </label>
          <p className="mt-3 text-sm">
            CPF enviado ao Mercado Pago. Não armazenamos seu CPF nem os dados do cartão.
          </p>
          {method === "pix" ? (
            <button
              className="editorial-button mt-5"
              disabled={busy || cpf.length < 11}
              onClick={() => void pay().catch(() => {})}
            >
              {busy ? "Preparando Pix…" : `Gerar Pix de ${money(offer.price_cents)}`}
            </button>
          ) : cardKey && cpf.length >= 11 ? (
            <CardPayment
              key={offer.price_cents + email}
              publicKey={cardKey}
              amount={offer.price_cents}
              email={email}
              onSubmit={pay}
            />
          ) : (
            <p className="mt-4">Informe o CPF para carregar o formulário seguro.</p>
          )}
        </section>
      )}
      {!enabled && (
        <p className="checkout-notice">
          Compra sem cadastro em configuração. Estamos preparando o envio seguro do acesso por
          e-mail.
        </p>
      )}
      <p ref={feedback} tabIndex={-1} role="status" className="mt-5">
        {message}
      </p>
    </section>
  );
}
