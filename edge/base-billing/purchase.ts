/** Private purchase-first API. A receipt token can inspect a purchase, never sign into an account. */
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MercadoPago } from "./mercado-pago.ts";
import { validCpf, pixDisplay, validatePixPayment } from "./pix.ts";
import { limitedBody } from "./signature.ts";
export const purchaseSchema = z.object({
  id: z.uuid(),
  buyer_email: z.email(),
  buyer_name: z.string(),
  receipt_hash: z.string(),
  user_id: z.uuid().nullable(),
  plan_id: z.uuid(),
  billing_mode: z.enum(["test", "production"]),
  payment_method: z.enum(["pix", "card"]),
  name: z.string(),
  price_cents: z.number().int().min(100),
  state: z.string(),
  provider_payment_id: z.string().nullable(),
  expires_at: z.string(),
  created_at: z.string(),
  period_end: z.string().nullable(),
  provider_version: z.number(),
  paid_at: z.string().nullable(),
  last_email_attempt: z.string().nullable(),
});
type Purchase = z.infer<typeof purchaseSchema>;
export async function receiptHash(value: string) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
async function rate(admin: SupabaseClient, value: string, secret: string, limit: number) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const hash = [
    ...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  const result = await admin.rpc("checkout_rate_limit", { p_key: hash, p_limit: limit });
  return !result.error && result.data === true;
}
async function recipient(admin: SupabaseClient, email: string) {
  const result = await admin.rpc("checkout_recipient", { p_email: email });
  if (result.error) throw new Error("Recipient lookup unavailable");
  return z.uuid().nullable().parse(result.data);
}
export async function sendPurchaseAccess(admin: SupabaseClient, order: Purchase, site: string) {
  const reserved = await admin.rpc("reserve_checkout_email", { p_order: order.id });
  if (reserved.error || !reserved.data) return false;
  const { error } = await admin.auth.signInWithOtp({
    email: order.buyer_email,
    options: { shouldCreateUser: false, emailRedirectTo: site + "/conta" },
  });
  return !error;
}
export async function reconcilePurchase(
  admin: SupabaseClient,
  mp: MercadoPago,
  payment: Record<string, unknown>,
  mode: string,
  site: string,
) {
  const id = z.uuid().parse(
    z
      .string()
      .parse(payment["external_reference"])
      .replace(/^purchase:/, ""),
  );
  if (payment["external_reference"] !== "purchase:" + id)
    throw new Error("Purchase reference mismatch");
  const row = await admin.from("checkout_orders").select("*").eq("id", id).single();
  if (row.error) throw new Error("Purchase unavailable");
  const order = purchaseSchema.parse(row.data);
  if (order.billing_mode !== mode) throw new Error("Purchase mode mismatch");
  const canonical = validatePixPayment(
    payment,
    { ...order, user_id: order.user_id ?? order.id, source_intent_id: null, coupon_code: null },
    mp.seller,
    Date.now(),
    "purchase:",
    order.payment_method,
  );
  let userId = order.user_id;
  // An old approved event cannot create a new account after a refund.
  if (
    canonical.status === "approved" &&
    canonical.modified >= order.provider_version &&
    !["refunded", "charged_back", "partially_refunded"].includes(order.state)
  ) {
    userId = await recipient(admin, order.buyer_email);
    if (!userId) {
      const created = await admin.auth.admin.createUser({
        email: order.buyer_email,
        email_confirm: false,
        user_metadata: { display_name: order.buyer_name },
      });
      if (created.error) {
        userId = await recipient(admin, order.buyer_email);
        if (!userId) throw new Error("Account delivery unavailable");
      } else userId = created.data.user.id;
    }
  }
  const applied = await admin.rpc("apply_checkout_payment", {
    p_order: order.id,
    p_payment: canonical.id,
    p_status: canonical.status,
    p_version: canonical.modified,
    p_approved_at: canonical.approved,
    p_customer: canonical.customer,
    p_mode: mode,
    p_user: userId,
  });
  if (applied.error) throw new Error("Purchase persistence unavailable");
  const saved = await admin.from("checkout_orders").select("*").eq("id", order.id).single();
  if (saved.error) throw new Error("Purchase unavailable");
  const current = purchaseSchema.parse(saved.data);
  let accessEmailSent = false;
  if (current.state === "approved" && !current.last_email_attempt)
    accessEmailSent = await sendPurchaseAccess(admin, current, site);
  return {
    order_id: current.id,
    state: current.state,
    price_cents: current.price_cents,
    period_end: current.period_end,
    expires_at: current.expires_at,
    payment_method: current.payment_method,
    access_email_sent: accessEmailSent,
    ...(current.payment_method === "pix" &&
    ["creating", "pending", "in_process"].includes(current.state)
      ? pixDisplay(payment)
      : { qr_code: null, qr_image: null }),
  };
}
async function findPurchasePayment(mp: MercadoPago, order: Purchase) {
  let canonical: Record<string, unknown> | null = null;
  if (order.provider_payment_id)
    canonical = await mp.request(
      "/v1/payments/" + z.string().regex(/^\d+$/).parse(order.provider_payment_id),
    );
  else {
    const search = await mp.request(
      "/v1/payments/search?external_reference=" +
        encodeURIComponent("purchase:" + order.id) +
        "&limit=100&offset=0",
    );
    const page = z
      .object({
        paging: z.object({ total: z.number().int().min(0).max(100) }),
        results: z.array(z.record(z.string(), z.unknown())),
      })
      .parse(search);
    if (page.results.length < page.paging.total) throw new Error("Purchase search incomplete");
    const matches = page.results.filter((x) => x["external_reference"] === "purchase:" + order.id);
    if (matches.length > 1) throw new Error("Ambiguous purchase");
    if (matches[0])
      canonical = await mp.request(
        "/v1/payments/" + z.coerce.string().regex(/^\d+$/).parse(matches[0]["id"]),
      );
  }

  return canonical;
}
const identity = z.object({
  email: z
    .email()
    .max(254)
    .transform((x) => x.trim().toLowerCase()),
  name: z.string().trim().min(2).max(100),
  plan_id: z.uuid(),
  coupon_code: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .regex(/^$|^[A-Z0-9_-]{3,40}$/)
    .default(""),
});
export async function handlePurchase(
  request: Request,
  route: string,
  admin: SupabaseClient,
  mp: MercadoPago,
  options: {
    enabled: boolean;
    cardEnabled: boolean;
    mode: string;
    site: string;
    secret: string;
    validationUser?: string | undefined;
    testEmail?: string | undefined;
  },
) {
  const reply = (data: unknown, status = 200) => ({ data, status });
  if (!options.enabled && ["purchase-quote", "purchase-create"].includes(route))
    return reply(
      {
        error:
          "Compra direta em configuração. O envio de acesso por e-mail precisa ser validado antes da abertura.",
      },
      503,
    );
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip || !(await rate(admin, "ip:" + ip, options.secret, 300)))
    return reply(
      { error: "Limite de consultas atingido. Aguarde antes de tentar novamente." },
      429,
    );
  const body = JSON.parse(await limitedBody(request, 8192));
  if (route === "purchase-quote" || route === "purchase-create") {
    const input = identity.parse(body);
    if (!(await rate(admin, "email:" + input.email, options.secret, 40)))
      return reply({ error: "Aguarde antes de tentar novamente." }, 429);
    if (options.validationUser) {
      const allowed = await recipient(admin, input.email);
      if (allowed !== options.validationUser)
        return reply(
          { error: "Compra em validação restrita. Este e-mail não está autorizado nesta etapa." },
          403,
        );
      if (!input.coupon_code) return reply({ error: "A validação exige cupom aplicado." }, 400);
    }
    if (options.mode === "test" && input.email !== options.testEmail)
      return reply({ error: "Use o comprador de teste autorizado." }, 403);
    if (route === "purchase-quote") {
      const offer = await admin.rpc("quote_billing_plan", {
        p_user: await recipient(admin, input.email),
        p_plan: input.plan_id,
        p_code: input.coupon_code,
        p_mode: options.mode,
      });
      if (offer.error)
        return reply(
          {
            error:
              "Cupom indisponível para este e-mail, esgotado ou vencido. Se já iniciou uma compra, retome o pedido original.",
          },
          400,
        );
      const terms = z
        .object({
          interval: z.literal("year"),
          price_cents: z.number().int().min(100),
          base_price_cents: z.number().int().positive(),
          discount_percent: z.number().int(),
          coupon_code: z.string().nullable(),
        })
        .parse(offer.data);
      return reply({ ...terms, plan_id: input.plan_id, test_mode: options.mode !== "production" });
    }
    const payment = z
      .object({
        order_id: z.uuid(),
        receipt_token: z.string().regex(/^[a-f0-9]{64}$/),
        payment_method: z.enum(["pix", "card"]),
        expected_price_cents: z.number().int().min(100),
        cpf: z.string().max(20),
        card: z
          .object({
            token: z.string().regex(/^[a-zA-Z0-9_-]{10,200}$/),
            payment_method_id: z.string().regex(/^[a-z0-9_]{2,40}$/),
            issuer_id: z
              .string()
              .regex(/^\d{1,20}$/)
              .optional(),
            installments: z.literal(1),
          })
          .optional(),
      })
      .parse(body);
    if (!validCpf(payment.cpf)) return reply({ error: "Confira o CPF informado." }, 400);
    if (payment.payment_method === "card" && (!options.cardEnabled || !payment.card))
      return reply({ error: "Cartão ainda em configuração. Nenhuma cobrança foi criada." }, 503);
    await mp.verifySeller();
    if (payment.payment_method === "card") {
      try {
        const methods = z
          .array(z.object({ id: z.string(), payment_type_id: z.string(), status: z.string() }))
          .parse(await mp.request("/v1/payment_methods"));
        if (
          !methods.some(
            (method) =>
              method.id === payment.card!.payment_method_id &&
              method.payment_type_id === "credit_card" &&
              method.status === "active",
          )
        )
          return reply(
            {
              error:
                "Este meio de pagamento não é um cartão de crédito disponível. Nenhuma cobrança foi criada.",
            },
            400,
          );
      } catch {
        return reply(
          {
            error:
              "Não foi possível conferir os cartões disponíveis. Nenhuma cobrança foi criada. Tente novamente mais tarde.",
          },
          503,
        );
      }
    }
    const reserved = await admin.rpc("reserve_checkout_order", {
      p_id: payment.order_id,
      p_email: input.email,
      p_name: input.name,
      p_hash: await receiptHash(payment.receipt_token),
      p_plan: input.plan_id,
      p_code: input.coupon_code,
      p_expected: payment.expected_price_cents,
      p_mode: options.mode,
      p_method: payment.payment_method,
    });
    if (reserved.error)
      return reply(
        {
          error:
            "Já existe uma compra em andamento, ou o desconto mudou. Retome o pedido existente antes de iniciar outro. Nenhum novo pagamento foi criado.",
        },
        409,
      );
    const order = purchaseSchema.parse(reserved.data);
    let canonical = await findPurchasePayment(mp, order);
    if (!canonical) {
      const payer = {
        email: order.buyer_email,
        identification: { type: "CPF", number: payment.cpf.replace(/[.\-\s]/g, "") },
      };
      canonical = await mp.request(
        "/v1/payments",
        "POST",
        {
          transaction_amount: order.price_cents / 100,
          description: order.name + " — 12 meses sem renovação automática",
          external_reference: "purchase:" + order.id,
          payer,
          notification_url: new URL(request.url).origin + "/functions/v1/base-billing/webhook",
          ...(order.payment_method === "pix"
            ? {
                payment_method_id: "pix",
                date_of_expiration: new Date(order.expires_at).toISOString(),
              }
            : {
                token: payment.card!.token,
                payment_method_id: payment.card!.payment_method_id,
                installments: 1,
                ...(payment.card!.issuer_id ? { issuer_id: payment.card!.issuer_id } : {}),
              }),
        },
        order.id,
      );
    }
    return reply({
      ...(await reconcilePurchase(admin, mp, canonical, options.mode, options.site)),
      test_mode: options.mode !== "production",
    });
  }
  const input = z
    .object({ order_id: z.uuid(), receipt_token: z.string().regex(/^[a-f0-9]{64}$/) })
    .parse(body);
  const result = await admin
    .from("checkout_orders")
    .select("*")
    .eq("id", input.order_id)
    .eq("receipt_hash", await receiptHash(input.receipt_token))
    .eq("billing_mode", options.mode)
    .single();
  if (result.error) return reply({ error: "Comprovante não encontrado." }, 404);
  const order = purchaseSchema.parse(result.data);
  if (route === "purchase-access")
    return reply({ sent: await sendPurchaseAccess(admin, order, options.site) });
  await mp.verifySeller();
  const canonical = await findPurchasePayment(mp, order);
  if (!canonical)
    return reply({
      order_id: order.id,
      state: order.state,
      price_cents: order.price_cents,
      period_end: order.period_end,
      expires_at: order.expires_at,
      payment_method: order.payment_method,
      qr_code: null,
      qr_image: null,
      test_mode: options.mode !== "production",
    });

  return reply({
    ...(await reconcilePurchase(admin, mp, canonical, options.mode, options.site)),
    test_mode: options.mode !== "production",
  });
}
