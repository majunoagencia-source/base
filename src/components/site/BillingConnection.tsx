import { useState } from "react";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/client";
export function BillingConnection() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <section className="academy-studio mt-8">
      <p className="eyebrow">Recebimentos</p>
      <h2 className="text-3xl">Mercado Pago</h2>
      <p className="mt-3">
        Confira a conta recebedora e o ambiente configurado. Esta consulta não cria assinatura ou
        cobrança.
      </p>
      <button
        type="button"
        className="editorial-button mt-5"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage("");
          try {
            const result = await getSupabase().functions.invoke("base-billing/verify", {
              body: {},
            });
            if (result.error)
              throw new Error(
                "Não foi possível verificar. Confira as chaves privadas e aguarde 30 segundos antes de repetir.",
              );
            const data = z
              .object({
                verified: z.literal(true),
                test_mode: z.boolean(),
                checkout_enabled: z.boolean(),
              })
              .parse(result.data);
            setMessage(
              "Conta recebedora verificada em " +
                (data.test_mode ? "teste" : "produção") +
                ". Novas assinaturas " +
                (data.checkout_enabled ? "habilitadas." : "desativadas."),
            );
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "Não foi possível verificar.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Verificando…" : "Verificar conexão"}
      </button>
      <p className="mt-4" role="status">
        {message}
      </p>
    </section>
  );
}
