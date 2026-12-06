import { handlePurchase, reconcilePurchase } from "./purchase.ts";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { MercadoPago, ProviderError, checkoutUrl, subscriptionVersion } from "./mercado-pago.ts";
import type { Terms } from "./mercado-pago.ts";
import { limitedBody, verifyMercadoPagoSignature } from "./signature.ts";
import { createPix, findPixPayment, pixOrderSchema, reconcilePix, validCpf } from "./pix.ts";
const resource = z.string().regex(/^[a-z0-9-]{1,120}$/i);
const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .max(40)
  .regex(/^$|^[A-Z0-9_-]{3,40}$/)
  .default("");
const offerSchema = z.object({
  plan_id: z.uuid(),
  name: z.string(),
  interval: z.enum(["month", "year"]),
  price_cents: z.number().int().min(100),
  base_price_cents: z.number().int().positive(),
  discount_percent: z.number().int().min(0).max(99),
  coupon_code: z.string().nullable(),
});
const intentSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  plan_id: z.uuid(),
  price_cents: z.number().int().positive(),
  interval: z.enum(["month", "year"]),
  name: z.string(),
  state: z.string(),
  provider_subscription_id: z.string().nullable(),
  checkout_url: z.string().nullable(),
  billing_mode: z.enum(["test", "production"]).default("test"),
  coupon_code: z.string().nullable().optional(),
  pix_transfer_allowed: z.boolean().default(false),
});
const subSchema = z
  .object({
    id: resource,
    external_reference: z.uuid(),
    payer_id: z.union([z.string(), z.number()]).optional(),
    init_point: z.string().optional(),
    last_modified: z.string().optional(),
    version: z.union([z.number().int().nonnegative(), z.string().regex(/^\d+$/)]).optional(),
    status: z.enum(["pending", "authorized", "paused", "cancelled"]),
  })
  .passthrough()
  .transform((sub) => ({ ...sub, version: subscriptionVersion(sub) }));
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
export async function handleBilling(
  request: Request,
  env: { get(name: string): string | undefined },
): Promise<Response> {
  const url = new URL(request.url);
  const route = url.pathname.split("/").at(-1);
  const site = env.get("BASE_SITE_URL") ?? "";
  const origin = request.headers.get("origin");
  const cors: Record<string, string> =
    origin === site
      ? {
          "Access-Control-Allow-Origin": site,
          "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          Vary: "Origin",
        }
      : {};
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }
  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, cors);
  }
  const token = env.get("MP_ACCESS_TOKEN") ?? "";
  const signing = env.get("MP_WEBHOOK_SECRET") ?? "";
  const mode = env.get("BASE_BILLING_MODE");
  const production = mode === "production";
  const seller = env.get(production ? "MP_SELLER_ID" : "MP_TEST_SELLER_ID") ?? "";
  const buyer = env.get("MP_TEST_BUYER_EMAIL") ?? "";
  // Production checkout has a separate kill switch; history/cancellation remain available.
  const tester = env.get("BASE_BILLING_TEST_USER_ID") ?? "";
  let configured = false;
  try {
    configured =
      (mode === "test" || production) &&
      !!token &&
      !!signing &&
      /^\d+$/.test(seller) &&
      (production || (/^[^@]+@testuser\.com$/.test(buyer) && z.uuid().safeParse(tester).success)) &&
      new URL(site).origin === site &&
      site.startsWith("https://");
  } catch {
    /* invalid site */
  }
  const checkoutEnabled = configured && (!production || env.get("BASE_BILLING_ENABLED") === "true");
  const pixEnabled = checkoutEnabled && env.get("BASE_PIX_ENABLED") === "true";
  const purchaseEnabled =
    checkoutEnabled &&
    env.get("BASE_PURCHASE_ENABLED") === "true" &&
    env.get("BASE_ACCESS_EMAIL_READY") === "true";
  const publicKey = env.get("MP_PUBLIC_KEY") ?? "";
  const validPublicKey =
    /^(APP_USR|TEST)-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      publicKey,
    );
  const cardEnabled = purchaseEnabled && validPublicKey && env.get("BASE_CARD_ENABLED") === "true";
  const validationUser = production ? env.get("BASE_BILLING_VALIDATION_USER_ID") : undefined;
  if (route === "status") {
    return json(
      {
        provider: "mercado_pago",
        test_mode: !production,
        configured,
        checkout_enabled: checkoutEnabled,
        validation_only: !!validationUser,
        pix_enabled: pixEnabled,
        purchase_enabled: purchaseEnabled,
        card_enabled: cardEnabled,
        public_key: cardEnabled ? publicKey : null,
      },
      200,
      cors,
    );
  }
  if (!configured) {
    return json(
      {
        error: "MERCADO_PAGO_NOT_CONFIGURED",
        message: "Pagamentos ainda não configurados.",
      },
      503,
      cors,
    );
  }
  const admin = createClient(env.get("SUPABASE_URL")!, env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const mp = new MercadoPago(token, seller, fetch, production ? "production" : "test");
  async function reconcile(subscriptionId: string, invoice?: Record<string, unknown>) {
    const sub = subSchema.parse(await mp.request("/preapproval/" + resource.parse(subscriptionId)));
    const row = await admin
      .from("billing_intents")
      .select("*")
      .eq("id", sub.external_reference)
      .single();
    if (row.error) {
      throw new Error("Intent unavailable");
    }
    const intent = intentSchema.parse(row.data);
    if (
      (!production && intent.user_id !== tester) ||
      intent.billing_mode !== mode ||
      (intent.provider_subscription_id && intent.provider_subscription_id !== sub.id)
    ) {
      throw new Error("Intent mismatch");
    }
    mp.validateSubscription(sub, intent);
    let payment = null;
    if (invoice) {
      const details = z
        .object({ payment: z.object({ id: z.union([z.string(), z.number()]) }) })
        .parse(invoice);
      const canonical = await mp.request(
        "/v1/payments/" + resource.parse(String(details.payment.id)),
      );
      payment = mp.validatePayment(canonical, invoice, intent, sub.id);
    }
    const result = await admin.rpc("apply_mp_event", {
      p_mode: mode,
      p_intent: intent.id,
      p_subscription: sub.id,
      p_customer: String(sub.payer_id ?? "pending"),
      p_version: sub.version,
      p_status: sub.status,
      p_payment: payment,
    });
    if (result.error) {
      throw new Error("Persistence unavailable");
    }
    return { intent, sub };
  }
  try {
    if (route === "webhook") {
      const ids = url.searchParams.getAll("data.id");
      if (
        ids.length !== 1 ||
        !(await verifyMercadoPagoSignature(
          ids[0] ?? "",
          request.headers.get("x-request-id") ?? "",
          request.headers.get("x-signature") ?? "",
          signing,
        ))
      ) {
        return json({ error: "Invalid signature" }, 401);
      }
      const event = z
        .object({
          type: z.string(),
          data: z.object({ id: z.union([z.string(), z.number()]) }),
          live_mode: z.literal(production),
        })
        .parse(JSON.parse(await limitedBody(request, 32_768)));
      const id = resource.parse(ids[0]);
      if (String(event.data.id).toLowerCase() !== id.toLowerCase()) {
        return json({ error: "Resource mismatch" }, 400);
      }
      await mp.verifySeller();
      if (event.type === "subscription_preapproval") {
        await reconcile(id);
      } else if (event.type === "subscription_authorized_payment") {
        const invoice = await mp.request("/authorized_payments/" + id);
        await reconcile(resource.parse(invoice["preapproval_id"]), invoice);
      } else if (event.type === "payment") {
        const canonicalPayment = await mp.request("/v1/payments/" + id);
        if (String(canonicalPayment["id"]) !== id)
          return json({ error: "Payment resource mismatch" }, 400);
        if (
          typeof canonicalPayment["external_reference"] === "string" &&
          canonicalPayment["external_reference"].startsWith("purchase:")
        ) {
          await reconcilePurchase(admin, mp, canonicalPayment, mode!, site);
          return json({ received: true }, 200, cors);
        }
        if (
          canonicalPayment["payment_method_id"] === "pix" &&
          String(canonicalPayment["external_reference"]).startsWith("pix:")
        ) {
          await reconcilePix(admin, mp, canonicalPayment, mode!);
          return json({ received: true });
        }
        const matches = await mp.request(
          "/authorized_payments/search?payment_id=" + encodeURIComponent(id),
        );
        const invoices = z.array(z.record(z.string(), z.unknown())).parse(matches["results"]);
        if (invoices.length !== 1) {
          return json({ error: "Invoice not uniquely resolved" }, 409);
        }
        const invoice = invoices[0];
        if (invoice === undefined) {
          return json({ error: "Invoice not resolved" }, 409);
        }
        await reconcile(resource.parse(invoice["preapproval_id"]), invoice);
      } else {
        return json({ received: true, ignored: true });
      }
      return json({ received: true });
    }
    if (
      ["purchase-quote", "purchase-create", "purchase-status", "purchase-access"].includes(
        route ?? "",
      )
    ) {
      if (origin !== site) return json({ error: "Origin not allowed" }, 403, cors);
      const result = await handlePurchase(request, route!, admin, mp, {
        enabled: purchaseEnabled,
        cardEnabled,
        mode: mode!,
        site,
        secret: env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        validationUser,
        testEmail: buyer,
      });
      return json(result.data, result.status, cors);
    }
    if (
      ![
        "checkout",
        "cancel",
        "history",
        "verify",
        "quote",
        "inspect",
        "pix-create",
        "pix-status",
        "pix-history",
      ].includes(route ?? "")
    ) {
      return json({ error: "Not found" }, 404, cors);
    }
    if (origin !== site) {
      return json({ error: "Origin not allowed" }, 403, cors);
    }
    const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!bearer) {
      return json({ error: "Authentication required" }, 401, cors);
    }
    const auth = await admin.auth.getUser(bearer);
    if (auth.error || !auth.data.user) {
      return json({ error: "Authentication required" }, 401, cors);
    }
    const user = auth.data.user;
    if (!production && user.id !== tester) {
      return json({ error: "Disponível somente para a conta de teste autorizada." }, 403, cors);
    }
    if (production && (!user.email || !user.email_confirmed_at))
      return json({ error: "Confirme seu e-mail antes de gerenciar uma assinatura." }, 403, cors);
    if (route === "pix-history") {
      const rows = await admin
        .from("pix_orders")
        .select(
          "id,plan_id,name,price_cents,state,expires_at,period_end,created_at,source_intent_id,coupon_code",
        )
        .eq("user_id", user.id)
        .eq("billing_mode", mode)
        .order("created_at", { ascending: false })
        .limit(10);
      if (rows.error) throw new Error("Pix history unavailable");
      return json({ orders: rows.data, test_mode: !production }, 200, cors);
    }
    if (route === "pix-status") {
      const payload = z
        .object({ order_id: z.uuid() })
        .parse(JSON.parse(await limitedBody(request, 8192)));
      const row = await admin
        .from("pix_orders")
        .select("*")
        .eq("id", payload.order_id)
        .eq("user_id", user.id)
        .eq("billing_mode", mode)
        .single();
      if (row.error) return json({ error: "Pedido Pix não encontrado." }, 404, cors);
      const throttle = await admin.rpc("reserve_billing_quote", { p_user: user.id });
      if (throttle.error || !throttle.data)
        return json({ error: "Aguarde alguns segundos antes de atualizar." }, 429, cors);
      await mp.verifySeller();
      const order = pixOrderSchema.parse(row.data);
      const payment = order.provider_payment_id
        ? await mp.request("/v1/payments/" + resource.parse(order.provider_payment_id))
        : await findPixPayment(mp, order);
      if (!payment)
        return json(
          {
            order_id: order.id,
            state: order.state,
            price_cents: order.price_cents,
            expires_at: order.expires_at,
            period_end: order.period_end,
            qr_code: null,
            qr_image: null,
            test_mode: !production,
          },
          200,
          cors,
        );
      return json(
        { ...(await reconcilePix(admin, mp, payment, mode!)), test_mode: !production },
        200,
        cors,
      );
    }
    if (route === "pix-create") {
      if (!pixEnabled) return json({ error: "Pagamento por Pix ainda não disponível." }, 503, cors);
      if (validationUser && user.id !== validationUser)
        return json({ error: "Pagamentos em validação restrita à conta autorizada." }, 403, cors);
      const payload = z
        .object({
          plan_id: z.uuid(),
          coupon_code: couponCode,
          expected_price_cents: z.number().int().min(100),
          source_intent_id: z.uuid().nullable().optional(),
          cpf: z.string().max(20),
        })
        .parse(JSON.parse(await limitedBody(request, 8192)));
      if (!validCpf(payload.cpf))
        return json({ error: "Informe um CPF válido no formulário de pagamento." }, 400, cors);
      if (validationUser && !payload.coupon_code)
        return json(
          { error: "A validação exige o desconto aplicado ou transferido da tentativa encerrada." },
          400,
          cors,
        );
      const throttle = await admin.rpc("reserve_checkout", { p_user: user.id });
      if (throttle.error || !throttle.data)
        return json({ error: "Aguarde 30 segundos antes de gerar novamente." }, 429, cors);
      await mp.verifySeller();
      const reserved = await admin.rpc("reserve_pix_order", {
        p_user: user.id,
        p_plan: payload.plan_id,
        p_mode: mode,
        p_code: payload.coupon_code,
        p_expected_price: payload.expected_price_cents,
        p_source: payload.source_intent_id ?? null,
      });
      if (reserved.error)
        return json(
          {
            error:
              "Não foi possível reservar o Pix. Encerre a assinatura recorrente pendente antes da troca; confira também desconto, plano e compras já em andamento.",
          },
          409,
          cors,
        );
      const order = pixOrderSchema.parse(reserved.data);
      let payment = order.provider_payment_id
        ? await mp.request("/v1/payments/" + resource.parse(order.provider_payment_id))
        : await findPixPayment(mp, order);
      if (!payment)
        payment = await createPix(
          mp,
          order,
          production ? user.email! : buyer,
          payload.cpf,
          env.get("SUPABASE_URL")! + "/functions/v1/base-billing/webhook",
        );
      return json(
        { ...(await reconcilePix(admin, mp, payment, mode!)), test_mode: !production },
        200,
        cors,
      );
    }
    if (route === "verify" || route === "inspect") {
      const roles = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .in("role", ["admin", "superadmin"])
        .limit(1);
      if (roles.error || !roles.data?.length)
        return json({ error: "Acesso administrativo necessário." }, 403, cors);
      const checkLimit = await admin.rpc("reserve_checkout", { p_user: user.id });
      if (checkLimit.error || !checkLimit.data)
        return json({ error: "Aguarde 30 segundos antes de verificar novamente." }, 429, cors);
      const verifiedSeller = await mp.verifySeller();
      if (route === "inspect") {
        const payerIsSeller =
          typeof verifiedSeller["email"] === "string" &&
          verifiedSeller["email"].toLowerCase() === user.email?.toLowerCase();
        const row = await admin
          .from("billing_intents")
          .select("*")
          .eq("user_id", user.id)
          .eq("billing_mode", mode)
          .eq("state", "creating")
          .maybeSingle();
        if (row.error) throw new Error("Intent unavailable");
        if (!row.data) return json({ inspection: "no_pending_creation" }, 200, cors);
        const intent = intentSchema.parse(row.data);
        const found = await mp.findByReference(intent.id);
        if (!found)
          return json(
            {
              inspection: "not_found",
              payer_is_seller: payerIsSeller,
              message:
                "Nenhuma assinatura com esta referência foi encontrada na consulta completa ao vendedor. A tentativa continua preservada para conferência." +
                (payerIsSeller
                  ? " Esta conta BASE usa o mesmo e-mail do vendedor Mercado Pago. Use uma conta compradora diferente para validar a compra."
                  : ""),
            },
            200,
            cors,
          );
        const sub = subSchema.parse(
          await mp.request("/preapproval/" + resource.parse(found["id"])),
        );
        mp.validateSubscription(sub, intent);
        const target = checkoutUrl(z.string().parse(sub["init_point"]), sub.id);
        const saved = await admin
          .from("billing_intents")
          .update({
            provider_subscription_id: sub.id,
            checkout_url: target,
            state: sub.status,
            provider_version: sub.version,
          })
          .eq("id", intent.id)
          .eq("state", "creating");
        if (saved.error) throw new Error("Persistence unavailable");
        return json(
          {
            inspection: "recovered",
            message:
              "Assinatura localizada e link recuperado. Nenhuma nova assinatura ou cobrança foi criada.",
          },
          200,
          cors,
        );
      }
      return json(
        { verified: true, test_mode: !production, checkout_enabled: checkoutEnabled },
        200,
        cors,
      );
    }
    if (route === "history") {
      const rows = await admin
        .from("billing_intents")
        .select(
          "id,plan_id,name,price_cents,interval,state,created_at,coupon_code,discount_percent,pix_transfer_allowed",
        )
        .eq("user_id", user.id)
        .eq("billing_mode", mode)
        .order("created_at", { ascending: false })
        .limit(25);
      if (rows.error) {
        throw new Error("History unavailable");
      }
      return json(
        {
          intents: rows.data,
          test_mode: !production,
          validation_allowed: !validationUser || user.id === validationUser,
        },
        200,
        cors,
      );
    }
    if (route === "quote") {
      const limit = await admin.rpc("reserve_billing_quote", { p_user: user.id });
      if (limit.error || !limit.data)
        return json({ error: "Aguarde alguns segundos antes de aplicar novamente." }, 429, cors);
      const payload = z
        .object({ plan_id: z.uuid(), coupon_code: couponCode })
        .parse(JSON.parse(await limitedBody(request, 8192)));
      const offer = await admin.rpc("quote_billing_plan", {
        p_user: user.id,
        p_plan: payload.plan_id,
        p_code: payload.coupon_code,
        p_mode: mode,
      });
      if (offer.error) {
        const coupon = await admin
          .from("billing_coupons")
          .select("active,expires_at,used_count,max_uses,restricted_user_id,plan_id,billing_mode")
          .eq("code", payload.coupon_code)
          .maybeSingle();
        const item = coupon.data;
        let reason = "Cupom inválido ou indisponível para este plano.";
        if (item && item.plan_id === payload.plan_id && item.billing_mode === mode) {
          if (item.restricted_user_id && item.restricted_user_id !== user.id)
            reason =
              "Este cupom é exclusivo de outra conta. Confira o e-mail conectado antes de continuar.";
          else if (!item.active || Date.parse(item.expires_at) <= Date.now())
            reason = "Este cupom está desativado ou venceu.";
          else if (item.used_count >= item.max_uses)
            reason =
              "O uso deste cupom já foi reservado. Se há uma compra pendente nesta conta, retome-a em vez de aplicar o cupom novamente. Para Pix, use a opção de troca nessa compra.";
        }
        return json(
          {
            error: reason,
          },
          400,
          cors,
        );
      }
      return json({ ...offerSchema.parse(offer.data), test_mode: !production }, 200, cors);
    }
    if (route === "checkout" && !checkoutEnabled)
      return json({ error: "Novas assinaturas temporariamente indisponíveis." }, 503, cors);
    if (route === "checkout" && validationUser && user.id !== validationUser)
      return json(
        { error: "Contratações em validação restrita. Aguarde a abertura do Clube." },
        403,
        cors,
      );
    const reserved = await admin.rpc("reserve_checkout", { p_user: user.id });
    if (reserved.error || !reserved.data) {
      return json({ error: "Aguarde 30 segundos antes de tentar novamente." }, 429, cors);
    }
    await mp.verifySeller();
    const body = JSON.parse(await limitedBody(request, 8192));
    if (route === "cancel") {
      const payload = z
        .object({
          intent_id: z.uuid(),
          confirm: z.literal(true),
          switch_to_pix: z.boolean().default(false),
          pending_only: z.boolean().default(false),
        })
        .parse(body);
      const row = await admin
        .from("billing_intents")
        .select("*")
        .eq("id", payload.intent_id)
        .eq("user_id", user.id)
        .eq("billing_mode", mode)
        .single();
      if (row.error) {
        return json({ error: "Assinatura não encontrada." }, 404, cors);
      }
      const intent = intentSchema.parse(row.data);
      if (!intent.provider_subscription_id) {
        return json(
          { error: "Criação inconclusiva; requer reconciliação pelo operador." },
          409,
          cors,
        );
      }
      const canonical = subSchema.parse(
        await mp.request("/preapproval/" + resource.parse(intent.provider_subscription_id)),
      );
      mp.validateSubscription(canonical, intent);
      if (
        (payload.switch_to_pix || payload.pending_only) &&
        canonical.status !== "pending" &&
        !(canonical.status === "cancelled" && (payload.pending_only || intent.pix_transfer_allowed))
      )
        return json(
          {
            error:
              "A assinatura já foi autorizada ou não pode transferir o desconto. Confira pagamentos antes de trocar para Pix.",
          },
          409,
          cors,
        );
      if (canonical.status !== "cancelled") {
        await mp.request("/preapproval/" + canonical.id, "PUT", { status: "cancelled" });
      }
      const result = await reconcile(canonical.id);
      if (result.sub.status !== "cancelled") {
        throw new Error("Cancellation not confirmed");
      }
      if (payload.switch_to_pix) {
        const marked = await admin
          .from("billing_intents")
          .update({ pix_transfer_allowed: true })
          .eq("id", intent.id)
          .eq("state", "cancelled");
        if (marked.error) throw new Error("Pix switch persistence unavailable");
      }
      return json({ cancelled: true, test_mode: !production }, 200, cors);
    }
    const payload = z
      .object({
        plan_id: z.uuid(),
        coupon_code: couponCode,
        expected_price_cents: z.number().int().positive().optional(),
      })
      .parse(body);
    if (validationUser && !payload.coupon_code)
      return json({ error: "A validação exige um cupom aplicado antes de continuar." }, 400, cors);
    const existing = await admin
      .from("billing_intents")
      .select("*")
      .eq("user_id", user.id)
      .eq("billing_mode", mode)
      .neq("state", "cancelled")
      .maybeSingle();
    if (existing.error) {
      throw new Error("Intent unavailable");
    }
    if (existing.data) {
      const intent = intentSchema.parse(existing.data);
      if (
        intent.plan_id === payload.plan_id &&
        (intent.coupon_code ?? "") === payload.coupon_code &&
        (!payload.coupon_code || intent.price_cents === payload.expected_price_cents) &&
        intent.state === "pending" &&
        intent.provider_subscription_id &&
        intent.checkout_url
      ) {
        const { sub } = await reconcile(intent.provider_subscription_id);
        if (sub.status === "pending") {
          return json(
            { url: checkoutUrl(intent.checkout_url, sub.id), test_mode: !production },
            200,
            cors,
          );
        }
      }
      return json(
        {
          error:
            "Já existe uma tentativa em andamento. Consulte Minha assinatura; uma criação inconclusiva requer reconciliação pelo operador.",
        },
        409,
        cors,
      );
    }
    const plan = await admin
      .from("plans")
      .select("id,name,price_cents,interval,currency")
      .eq("id", payload.plan_id)
      .eq("active", true)
      .single();
    if (plan.error || plan.data.currency !== "brl") {
      return json({ error: "Plano indisponível." }, 400, cors);
    }
    const terms = z
      .object({
        price_cents: z.number().int().positive(),
        interval: z.enum(["month", "year"]),
        name: z.string(),
      })
      .parse(plan.data);
    const created = payload.coupon_code
      ? await admin.rpc("create_coupon_billing_intent", {
          p_user: user.id,
          p_plan: payload.plan_id,
          p_code: payload.coupon_code,
          p_mode: mode,
          p_expected_price: payload.expected_price_cents ?? null,
        })
      : await admin
          .from("billing_intents")
          .insert({ user_id: user.id, plan_id: plan.data.id, ...terms, billing_mode: mode })
          .select("*")
          .single();
    if (created.error) {
      return json(
        {
          error:
            "Cupom/valor indisponível ou tentativa já reservada. Aplique o cupom novamente e consulte Minha assinatura.",
        },
        409,
        cors,
      );
    }
    const intent = intentSchema.parse(created.data);
    // A timed-out POST remains 'creating'. Never blindly repeat a possibly successful charge setup.
    const sub = subSchema.parse(
      await mp.create(intent, intent.name, production ? user.email! : buyer, site),
    );
    mp.validateSubscription(sub, intent);
    const target = checkoutUrl(z.string().parse(sub["init_point"]), sub.id);
    const saved = await admin
      .from("billing_intents")
      .update({
        provider_subscription_id: sub.id,
        checkout_url: target,
        state: sub.status,
        provider_version: sub.version,
      })
      .eq("id", intent.id)
      .eq("state", "creating");
    if (saved.error) {
      throw new Error("Persistence unavailable");
    }
    return json({ url: target, test_mode: !production }, 200, cors);
  } catch (error) {
    if (route?.startsWith("purchase-") || route?.startsWith("pix-")) {
      console.warn(
        "base_checkout_failure",
        JSON.stringify({
          route,
          ...(error instanceof ProviderError
            ? { status: error.status, operation: error.operation, reason: error.reason }
            : error instanceof z.ZodError
              ? { reason: "schema", fields: error.issues.map((issue) => issue.path.join(".")) }
              : { reason: "confirmation_unavailable" }),
        }),
      );
    }
    if (route === "inspect") {
      const allowed = [
        "Provider search incomplete",
        "Ambiguous provider subscription",
        "Intent unavailable",
        "Persistence unavailable",
        "Invalid checkout URL",
        "Subscription terms mismatch",
      ];
      console.warn(
        "base_billing_inspection",
        JSON.stringify(
          error instanceof ProviderError
            ? { status: error.status, operation: error.operation, reason: error.reason }
            : error instanceof z.ZodError
              ? { reason: "schema", fields: error.issues.map((issue) => issue.path.join(".")) }
              : {
                  reason:
                    error instanceof Error && allowed.includes(error.message)
                      ? error.message
                      : "unclassified",
                },
        ),
      );
    }
    if (error instanceof ProviderError) {
      const detail =
        error.reason === "payer_is_seller"
          ? "Use uma conta compradora diferente da conta vendedora."
          : error.reason === "amount_rejected"
            ? "O valor não foi aceito pelo Mercado Pago. Solicite a conferência à administração."
            : "Não foi possível preparar o pagamento no Mercado Pago.";
      return json(
        {
          error:
            detail + " Sua tentativa foi preservada; não pague novamente antes da conferência.",
        },
        502,
        cors,
      );
    }
    if (route === "inspect" && error instanceof z.ZodError)
      return json(
        {
          error:
            "Resposta do provedor incompatível nos campos: " +
            error.issues.map((issue) => issue.path.join(".")).join(", "),
        },
        502,
        cors,
      );
    return json(
      { error: "Não foi possível confirmar a operação. Consulte sua assinatura antes de repetir." },
      502,
      cors,
    );
  }
}
