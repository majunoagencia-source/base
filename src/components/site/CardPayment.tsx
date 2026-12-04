import { useEffect, useId, useRef, useState } from "react";
import { z } from "zod";
const cardData = z.object({
  token: z.string().min(10).max(200),
  payment_method_id: z.string(),
  issuer_id: z.coerce.string().optional(),
  installments: z.literal(1),
});
type Controller = { unmount: () => Promise<void> | void };
type MercadoConstructor = new (
  key: string,
  options: { locale: string },
) => {
  bricks: () => {
    create: (type: string, id: string, settings: Record<string, unknown>) => Promise<Controller>;
  };
};
let sdk: Promise<MercadoConstructor> | undefined;
function loadSdk() {
  if (!sdk)
    sdk = new Promise<MercadoConstructor>((resolve, reject) => {
      const available = (window as unknown as { MercadoPago?: MercadoConstructor }).MercadoPago;
      if (available) {
        resolve(available);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://sdk.mercadopago.com/js/v2";
      script.async = true;
      const timer = setTimeout(() => {
        script.remove();
        sdk = undefined;
        reject(new Error("SDK timeout"));
      }, 15000);
      script.onload = () => {
        clearTimeout(timer);
        const Constructor = (window as unknown as { MercadoPago?: MercadoConstructor }).MercadoPago;
        if (Constructor) resolve(Constructor);
        else {
          sdk = undefined;
          reject(new Error("SDK unavailable"));
        }
      };
      script.onerror = () => {
        clearTimeout(timer);
        script.remove();
        sdk = undefined;
        reject(new Error("SDK unavailable"));
      };
      document.head.append(script);
    });
  return sdk;
}
export function CardPayment({
  publicKey,
  amount,
  email,
  onSubmit,
}: {
  publicKey: string;
  amount: number;
  email: string;
  onSubmit: (card: z.infer<typeof cardData>) => Promise<void>;
}) {
  const id = "base-card-" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const callback = useRef(onSubmit);
  callback.current = onSubmit;
  const [message, setMessage] = useState("Carregando ambiente seguro do cartão…");
  useEffect(() => {
    let live = true;
    let controller: Controller | undefined;
    void loadSdk()
      .then(async (Constructor) => {
        if (!live) return;
        const client = new Constructor(publicKey, { locale: "pt-BR" });
        const mounted = await client.bricks().create("cardPayment", id, {
          initialization: { amount: amount / 100, payer: { email } },
          customization: {
            paymentMethods: {
              minInstallments: 1,
              maxInstallments: 1,
              types: { excluded: ["debit_card", "prepaid_card"] },
            },
          },
          callbacks: {
            onReady: () => {
              if (live)
                setMessage(
                  "Dados do cartão protegidos pelo Mercado Pago. Pagamento em uma parcela, sem renovação automática.",
                );
            },
            onSubmit: async (data: unknown) => {
              try {
                await callback.current(cardData.parse(data));
              } catch {
                if (live)
                  setMessage(
                    "Não foi possível concluir. Confira a mensagem da compra antes de tentar novamente.",
                  );
                throw new Error("Payment could not be confirmed");
              }
            },
            onError: () => {
              if (live)
                setMessage(
                  "Não foi possível carregar ou validar o cartão. Nenhuma aprovação foi confirmada.",
                );
            },
          },
        });
        if (live) controller = mounted;
        else void mounted.unmount();
      })
      .catch(() => {
        if (live) setMessage("O formulário seguro não carregou. Atualize a página ou escolha Pix.");
      });
    return () => {
      live = false;
      void controller?.unmount();
    };
  }, [id, publicKey, amount, email]);
  return (
    <section aria-label="Pagamento seguro com cartão">
      <p role="status" className="my-4 text-sm">
        {message}
      </p>
      <div id={id} />
    </section>
  );
}
