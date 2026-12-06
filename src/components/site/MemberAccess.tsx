import { hasPaidAccess } from "@/lib/membership";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";

export function MemberAccess({
  userId,
  paymentReturn = false,
}: {
  userId: string;
  paymentReturn?: boolean;
}) {
  const navigate = useNavigate();
  const [state, setState] = useState<"loading" | "active" | "pending" | "error">("loading");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    let requestTimer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;
    setState("loading");
    async function check() {
      try {
        controller = new AbortController();
        const request = getSupabase()
          .from("subscriptions")
          .select("status,current_period_end")
          .eq("user_id", userId)
          .abortSignal(controller.signal);
        const result = await Promise.race([
          request,
          new Promise<never>((_, reject) => {
            requestTimer = setTimeout(() => {
              controller?.abort();
              reject(new Error("Tempo de consulta excedido"));
            }, 15000);
          }),
        ]);
        if (requestTimer) clearTimeout(requestTimer);
        if (result.error) throw result.error;
        const rows = z
          .array(z.object({ status: z.string(), current_period_end: z.string() }))
          .parse(result.data);
        if (!live) return;
        const active = hasPaidAccess(rows);
        setState(active ? "active" : "pending");
        if (active && paymentReturn) {
          void navigate({ to: "/conta", replace: true });
          return;
        }
        if (paymentReturn && ++attempts < 20) timer = setTimeout(() => void check(), 3000);
      } catch {
        if (live) setState("error");
      } finally {
        if (requestTimer) clearTimeout(requestTimer);
      }
    }
    void check();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
      if (requestTimer) clearTimeout(requestTimer);
      controller?.abort();
    };
  }, [userId, paymentReturn, revision, navigate]);
  return (
    <section className="mt-8 border border-border bg-cream p-6" aria-label="Acesso ao Clube">
      <p className="eyebrow text-terracotta-strong">Meu espaço · Clube BASE</p>
      <h2 className="mt-3 text-3xl">
        {state === "active"
          ? "Seu acesso premium está ativo."
          : paymentReturn
            ? "Conferindo seu pagamento"
            : "Minha assinatura"}
      </h2>
      <p role="status" className="mt-4">
        {state === "loading"
          ? "Consultando sua assinatura…"
          : state === "error"
            ? "Não foi possível consultar seu acesso. Tente atualizar."
            : state === "active"
              ? "Explore os cursos e materiais premium publicados na BASE."
              : paymentReturn
                ? "O acesso será liberado quando o Mercado Pago confirmar o pagamento ao servidor. Isso pode levar alguns instantes. Você não precisa pagar novamente."
                : "Nenhuma assinatura paga ativa foi confirmada para esta conta."}
      </p>
      <div className="mt-5 flex flex-wrap gap-4">
        {state === "active" ? (
          <>
            <Link to="/academia" className="editorial-button">
              Acessar meus cursos
            </Link>
            <Link to="/biblioteca" className="text-link">
              Minha biblioteca
            </Link>
          </>
        ) : (
          <Link to="/clube" className="editorial-button">
            Ver planos e assinatura
          </Link>
        )}
        <button
          type="button"
          className="text-link"
          disabled={state === "loading"}
          onClick={() => setRevision((r) => r + 1)}
        >
          Atualizar acesso
        </button>
      </div>
    </section>
  );
}
