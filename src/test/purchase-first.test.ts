// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { MercadoPago } from "../../edge/base-billing/mercado-pago";
import { handlePurchase, reconcilePurchase, receiptHash } from "../../edge/base-billing/purchase";
const id = "00000000-0000-4000-a000-000000000920";
const user = "00000000-0000-4000-a000-000000000901";
const order = {
  id,
  buyer_email: "buyer@example.invalid",
  buyer_name: "Buyer",
  receipt_hash: "a".repeat(64),
  user_id: null,
  plan_id: "00000000-0000-4000-a000-000000000910",
  billing_mode: "production",
  payment_method: "pix",
  name: "Anual",
  price_cents: 194,
  state: "creating",
  provider_payment_id: null,
  expires_at: new Date(Date.now() + 86400000).toISOString(),
  created_at: new Date().toISOString(),
  period_end: null,
  provider_version: -1,
  paid_at: null,
  last_email_attempt: null,
};
const canonical = {
  id: 123,
  external_reference: "purchase:" + id,
  collector_id: 42,
  payment_method_id: "pix",
  currency_id: "BRL",
  live_mode: true,
  transaction_amount: 1.94,
  status: "pending",
  date_last_updated: new Date().toISOString(),
  date_approved: null,
};
const options = {
  enabled: true,
  cardEnabled: false,
  mode: "production",
  site: "https://base.example",
  secret: "test-service-key",
};
const res = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const admin = () =>
  createClient("https://db.example", "test-service-key", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
beforeEach(() => vi.stubGlobal("crypto", webcrypto));
afterEach(() => vi.unstubAllGlobals());
describe("Compra primeiro e entrega posterior", () => {
  it("flag de e-mail fechada não acessa APIs de compra nem cria usuário", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const result = await handlePurchase(
      new Request("https://db.example/purchase-create"),
      "purchase-create",
      admin(),
      new MercadoPago("secret", "42", fetch, "production"),
      { ...options, enabled: false },
    );
    expect(result.status).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("hash do comprovante é estável e token não é autenticação", async () => {
    expect(await receiptHash("a".repeat(64))).toMatch(/^[a-f0-9]{64}$/);
    expect(await receiptHash("a".repeat(64))).not.toBe("a".repeat(64));
  });
  it("pendente só persiste pagamento: não cria conta e não envia link", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null });
        if (url.includes("/rest/v1/checkout_orders")) return res(order);
        if (url.endsWith("/rpc/apply_checkout_payment")) return res(null);
        throw new Error("Unexpected request");
      }),
    );
    await reconcilePurchase(
      admin(),
      new MercadoPago("secret", "42", fetch, "production"),
      canonical,
      "production",
      options.site,
    );
    expect(calls.some((c) => c.url.includes("/auth/"))).toBe(false);
    expect(calls.find((c) => c.url.endsWith("/rpc/apply_checkout_payment"))?.body).toMatchObject({
      p_user: null,
      p_status: "pending",
    });
  });
  it("aprovação cria conta sem confirmar e-mail ou retornar sessão e solicita link depois da persistência", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    let reads = 0;
    let applied = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = init?.body ? JSON.parse(String(init.body)) : null;
        calls.push({ url, body });
        if (url.includes("/rest/v1/checkout_orders"))
          return res(++reads === 1 ? order : { ...order, state: "approved", user_id: user });
        if (url.endsWith("/rpc/checkout_recipient")) return res(null);
        if (url.endsWith("/auth/v1/admin/users"))
          return res({ id: user, email: order.buyer_email });
        if (url.endsWith("/rpc/apply_checkout_payment")) {
          applied = true;
          return res(null);
        }
        if (url.endsWith("/rpc/reserve_checkout_email")) {
          expect(applied).toBe(true);
          return res(true);
        }
        if (url.includes("/auth/v1/otp")) return res({});
        throw new Error("Unexpected request " + url);
      }),
    );
    const result = await reconcilePurchase(
      admin(),
      new MercadoPago("secret", "42", fetch, "production"),
      { ...canonical, status: "approved", date_approved: new Date().toISOString() },
      "production",
      options.site,
    );
    expect(calls.find((c) => c.url.endsWith("/auth/v1/admin/users"))?.body).toMatchObject({
      email: order.buyer_email,
      email_confirm: false,
    });
    expect(calls.find((c) => c.url.endsWith("/rpc/apply_checkout_payment"))?.body).toMatchObject({
      p_user: user,
      p_status: "approved",
    });
    expect(result).not.toHaveProperty("access_token");
    expect(result).not.toHaveProperty("email");
    expect(result.access_email_sent).toBe(true);
  });
  it("valor, referência ou aprovação sem data não criam conta", async () => {
    const fetcher = vi.fn(async () => res(order));
    vi.stubGlobal("fetch", fetcher);
    for (const change of [
      { transaction_amount: 97 },
      { collector_id: 43 },
      { status: "approved", date_approved: null },
    ])
      await expect(
        reconcilePurchase(
          admin(),
          new MercadoPago("secret", "42", fetch, "production"),
          { ...canonical, ...change },
          "production",
          options.site,
        ),
      ).rejects.toThrow();
    expect(fetcher.mock.calls).toHaveLength(3);
  });
  it("comprovante inválido não consulta Mercado Pago nem o cadastro", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.endsWith("/rpc/checkout_rate_limit")) return res(true);
        if (url.includes("/rest/v1/checkout_orders")) return res({ message: "not found" }, 406);
        throw new Error("Unexpected request");
      }),
    );
    const result = await handlePurchase(
      new Request("https://db.example/purchase-status", {
        method: "POST",
        headers: { "cf-connecting-ip": "192.0.2.1" },
        body: JSON.stringify({ order_id: id, receipt_token: "f".repeat(64) }),
      }),
      "purchase-status",
      admin(),
      new MercadoPago("secret", "42", fetch, "production"),
      options,
    );
    expect(result.status).toBe(404);
    expect(urls.some((u) => u.includes("api.mercadopago") || u.includes("/auth/"))).toBe(false);
  });
});

it("recusa débito antes de reservar cupom ou criar cobrança", async () => {
  const calls: Array<{ url: string; method: string }> = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, method: init?.method ?? "GET" });
      if (url.endsWith("/rpc/checkout_rate_limit")) return res(true);
      if (url.endsWith("/users/me")) return res({ id: 42, site_id: "MLB", tags: [] });
      if (url.endsWith("/v1/payment_methods"))
        return res([{ id: "debvisa", payment_type_id: "debit_card", status: "active" }]);
      throw new Error("Unexpected request");
    }),
  );
  const result = await handlePurchase(
    new Request("https://db.example/purchase-create", {
      method: "POST",
      headers: { "cf-connecting-ip": "192.0.2.1" },
      body: JSON.stringify({
        email: order.buyer_email,
        name: order.buyer_name,
        plan_id: order.plan_id,
        order_id: id,
        receipt_token: "f".repeat(64),
        payment_method: "card",
        expected_price_cents: 194,
        cpf: "52998224725",
        card: { token: "fixture_card_token", payment_method_id: "debvisa", installments: 1 },
      }),
    }),
    "purchase-create",
    admin(),
    new MercadoPago("secret", "42", fetch, "production"),
    { ...options, cardEnabled: true },
  );
  expect(result.status).toBe(400);
  expect(
    calls.some(
      (call) =>
        call.url.includes("reserve_checkout_order") ||
        call.url.endsWith("/v1/payments") ||
        call.url.includes("/auth/"),
    ),
  ).toBe(false);
});
