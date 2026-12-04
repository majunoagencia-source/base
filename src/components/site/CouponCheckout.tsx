import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
const offerSchema = z.object({
  plan_id: z.uuid(),
  price_cents: z.number().int().min(100),
  base_price_cents: z.number().int().positive(),
  discount_percent: z.number().int().min(1).max(99),
  coupon_code: z.string(),
  test_mode: z.boolean(),
});
const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function CouponCheckout({
  planId,
  interval,
  testMode,
  enabled,
  busy,
  validationOnly,
  checkout,
}: {
  planId: string;
  interval: "month" | "year";
  testMode: boolean;
  enabled: boolean;
  busy: boolean;
  validationOnly: boolean;
  checkout: (body: Record<string, string | number | boolean>) => void;
}) {
  const [code, setCode] = useState("");
  const [offer, setOffer] = useState<z.infer<typeof offerSchema> | null>(null);
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState("");
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  return (
    <div>
      <form
        className="mb-5 border-t border-border pt-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const request = ++generation.current;
          setApplying(true);
          setMessage("");
          setOffer(null);
          try {
            const result = await getSupabase().functions.invoke("base-billing/quote", {
              body: { plan_id: planId, coupon_code: code.trim().toUpperCase() },
            });
            if (result.error) {
              const context = (result.error as { context?: unknown }).context;
              if (context instanceof Response) {
                const detail = z.object({ error: z.string() }).safeParse(await context.json());
                if (detail.success) throw new Error(detail.data.error);
              }
              throw new Error("Não foi possível aplicar o cupom.");
            }
            const data = offerSchema.parse(result.data);
            if (data.plan_id !== planId || data.test_mode !== testMode)
              throw new Error("Atualize a página antes de aplicar o cupom.");
            if (generation.current === request) setOffer(data);
          } catch (error) {
            if (generation.current === request)
              setMessage(
                error instanceof z.ZodError
                  ? "Resposta de desconto inválida. Atualize a página."
                  : error instanceof Error
                    ? error.message
                    : "Cupom indisponível.",
              );
          } finally {
            if (generation.current === request) setApplying(false);
          }
        }}
      >
        <label>
          Cupom de desconto
          <input
            className="form-input"
            maxLength={40}
            pattern={"[A-Za-z0-9_\\-]{3,40}"}
            required
            autoComplete="off"
            value={code}
            onChange={(e) => {
              generation.current++;
              setApplying(false);
              setCode(e.target.value.toUpperCase());
              setOffer(null);
              setMessage("");
            }}
          />
        </label>
        <div className="mt-3 flex gap-4">
          <button
            type="submit"
            className="underline"
            disabled={!enabled || busy || applying || !code.trim()}
          >
            {applying ? "Aplicando…" : "Aplicar cupom"}
          </button>
          {code && (
            <button
              type="button"
              className="underline"
              onClick={() => {
                generation.current++;
                setApplying(false);
                setCode("");
                setOffer(null);
                setMessage("");
              }}
            >
              Remover
            </button>
          )}
        </div>
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
        {offer && (
          <div className="mt-4 bg-cream p-4" role="status">
            <p>
              {offer.coupon_code} · {offer.discount_percent}% de desconto
            </p>
            <p className="mt-2">
              <s>{money(offer.base_price_cents)}</s>{" "}
              <strong className="ml-2 text-2xl">{money(offer.price_cents)}</strong> /{" "}
              {interval === "year" ? "ano" : "mês"}
            </p>
            <p className="mt-2 text-sm">
              Este valor também será cobrado nas renovações automáticas, até o cancelamento.
            </p>
          </div>
        )}
      </form>
      {validationOnly && (
        <p className="mb-4 text-sm">
          Contratações em validação restrita. A conta autorizada deve aplicar o cupom para
          continuar.
        </p>
      )}
      <button
        type="button"
        disabled={
          !enabled || busy || applying || (!!code.trim() && !offer) || (validationOnly && !offer)
        }
        className="editorial-button"
        onClick={() =>
          checkout({
            plan_id: planId,
            ...(offer
              ? { coupon_code: offer.coupon_code, expected_price_cents: offer.price_cents }
              : {}),
          })
        }
      >
        {busy
          ? "Preparando pagamento…"
          : !enabled
            ? "Assinaturas indisponíveis"
            : testMode
              ? "Abrir checkout de teste"
              : offer
                ? `Assinar por ${money(offer.price_cents)}`
                : "Assinar com Mercado Pago"}
      </button>
    </div>
  );
}
