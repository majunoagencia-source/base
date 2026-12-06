// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { handleBilling } from "../../edge/base-billing/handler";
const user = "00000000-0000-4000-a000-000000000001";
const intent = {
  id: "00000000-0000-4000-a000-000000000100",
  user_id: user,
  plan_id: "00000000-0000-4000-a000-000000000010",
  price_cents: 2450,
  interval: "month",
  name: "Plano teste",
  state: "creating",
  provider_subscription_id: null,
  checkout_url: null,
};
const sub = {
  id: "sub-1",
  external_reference: intent.id,
  version: 1,
  status: "authorized",
  collector_id: 42,
  payer_id: 77,
  auto_recurring: {
    frequency: 1,
    frequency_type: "months",
    transaction_amount: 24.5,
    currency_id: "BRL",
  },
};
const config: Record<string, string> = {
  BASE_SITE_URL: "https://base.example",
  BASE_BILLING_MODE: "test",
  MP_ACCESS_TOKEN: "APP_USR-secret",
  MP_WEBHOOK_SECRET: "mp-secret",
  MP_TEST_SELLER_ID: "42",
  MP_TEST_BUYER_EMAIL: "buyer@testuser.com",
  BASE_BILLING_TEST_USER_ID: user,
  SUPABASE_URL: "https://db.example",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
};
const env = (overrides: Record<string, string> = {}) => ({
  get: (key: string) => ({ ...config, ...overrides })[key],
});
function req(route: string, body: unknown = {}, headers: Record<string, string> = {}) {
  return new Request("https://db.example/functions/v1/base-billing/" + route, {
    method: "POST",
    headers: {
      origin: config["BASE_SITE_URL"]!,
      authorization: "Bearer valid-user-jwt",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
afterEach(() => vi.unstubAllGlobals());
async function webhook(type = "subscription_preapproval", id = "sub-1", live = false) {
  vi.stubGlobal("crypto", webcrypto);
  const ts = Math.floor(Date.now() / 1000);
  const key = await webcrypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("mp-secret"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await webcrypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode("id:" + id + ";request-id:req-1;ts:" + ts + ";"),
  );
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return req(
    "webhook?data.id=" + id,
    { type, live_mode: live, data: { id } },
    { "x-request-id": "req-1", "x-signature": "ts=" + ts + ",v1=" + hash },
  );
}
describe("Rotas de cobrança Mercado Pago", () => {
  it("sem credenciais e em produção não inicia checkout", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect((await handleBilling(req("checkout"), env({ MP_ACCESS_TOKEN: "" }))).status).toBe(503);
    expect(
      (await handleBilling(req("checkout"), env({ BASE_BILLING_MODE: "production" }))).status,
    ).toBe(503);
    expect(
      await (await handleBilling(req("status"), env({ MP_ACCESS_TOKEN: "" }))).json(),
    ).toMatchObject({ configured: false });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("bloqueia outra origem e falta de JWT antes de acessar o provedor", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect(
      (await handleBilling(req("checkout", {}, { origin: "https://evil.invalid" }), env())).status,
    ).toBe(403);
    expect((await handleBilling(req("checkout", {}, { authorization: "" }), env())).status).toBe(
      401,
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("webhook com assinatura falsa não consulta APIs nem persiste evento", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect((await handleBilling(req("webhook?data.id=sub-1"), env())).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("assinatura autorizada é reconciliada sem inventar pagamento aprovado", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input);
        calls.push({ url, body: options?.body ? JSON.parse(String(options.body)) : null });
        if (url.endsWith("/users/me")) {
          return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
        }
        if (url.endsWith("/preapproval/sub-1")) {
          return response(sub);
        }
        if (url.includes("/rest/v1/billing_intents")) {
          return response(intent);
        }
        if (url.endsWith("/rpc/apply_mp_event")) {
          return response(null);
        }
        throw new Error("Unexpected request " + url);
      }),
    );
    expect((await handleBilling(await webhook(), env())).status).toBe(200);
    expect(calls.find((c) => c.url.endsWith("/rpc/apply_mp_event"))?.body).toMatchObject({
      p_intent: intent.id,
      p_status: "authorized",
      p_payment: null,
    });
  });
  it("troca de vendedor no registro canônico impede persistência", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/users/me")) {
        return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
      }
      if (url.endsWith("/preapproval/sub-1")) {
        return response({ ...sub, collector_id: 999 });
      }
      if (url.includes("/rest/v1/billing_intents")) {
        return response(intent);
      }
      throw new Error("Unexpected request");
    });
    vi.stubGlobal("fetch", fetcher);
    expect((await handleBilling(await webhook(), env())).status).toBe(502);
    expect(fetcher.mock.calls.some((c) => String(c[0]).includes("apply_mp_event"))).toBe(false);
  });
  it("rejeita alteração do ID do corpo mesmo com URL assinada válida", async () => {
    const original = await webhook();
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const altered = new Request(original.url, {
      method: "POST",
      headers: original.headers,
      body: JSON.stringify({
        type: "subscription_preapproval",
        live_mode: false,
        data: { id: "sub-2" },
      }),
    });
    expect((await handleBilling(altered, env())).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("limita testes à conta BASE designada", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(response({ id: "00000000-0000-4000-a000-000000000002" }));
    vi.stubGlobal("fetch", fetcher);
    expect((await handleBilling(req("checkout", { plan_id: intent.plan_id }), env())).status).toBe(
      403,
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("histórico consulta somente o usuário autenticado", async () => {
    const urls: Array<string> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.includes("/auth/v1/user")) {
          return response({ id: user });
        }
        if (url.includes("/rest/v1/billing_intents")) {
          return response([]);
        }
        throw new Error("Unexpected request");
      }),
    );
    expect((await handleBilling(req("history"), env())).status).toBe(200);
    expect(urls.some((url) => url.includes("user_id=eq." + user))).toBe(true);
  });

  it("checkout usa preço do banco e cria uma única intenção antes de chamar o provedor", async () => {
    const calls: Array<{ url: string; method: string; body: Record<string, unknown> | null }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input),
          method = options?.method ?? "GET";
        const body = options?.body ? JSON.parse(String(options.body)) : null;
        calls.push({ url, method, body });
        if (url.includes("/auth/v1/user")) {
          return response({ id: user });
        }
        if (url.endsWith("/rpc/reserve_checkout")) {
          return response(true);
        }
        if (url.endsWith("/users/me")) {
          return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
        }
        if (url.includes("/rest/v1/plans")) {
          return response({
            id: intent.plan_id,
            name: intent.name,
            price_cents: 2450,
            interval: "month",
            currency: "brl",
          });
        }
        if (url.includes("/rest/v1/billing_intents") && method === "GET") {
          return response(null);
        }
        if (url.includes("/rest/v1/billing_intents") && method === "POST") {
          return response(intent);
        }
        if (url.includes("/rest/v1/billing_intents") && method === "PATCH") {
          return new Response(null, { status: 204 });
        }
        if (url.endsWith("/preapproval")) {
          return response({
            ...sub,
            status: "pending",
            init_point:
              "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=sub-1",
          });
        }
        throw new Error("Unexpected request " + url);
      }),
    );
    const result = await handleBilling(
      req("checkout", { plan_id: intent.plan_id, price_cents: 1, user_id: "other" }),
      env(),
    );
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ test_mode: true });
    const provider = calls.filter((c) => c.url.endsWith("/preapproval"));
    expect(provider).toHaveLength(1);
    expect(provider[0]?.body).toMatchObject({
      external_reference: intent.id,
      status: "pending",
      auto_recurring: { transaction_amount: 24.5 },
    });
    expect(
      calls.find((c) => c.url.includes("billing_intents") && c.method === "POST")?.body,
    ).toMatchObject({ user_id: user, price_cents: 2450 });
  });
  it("tentativa inconclusiva impede nova assinatura no provedor", async () => {
    const urls: Array<string> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.includes("/auth/v1/user")) {
          return response({ id: user });
        }
        if (url.endsWith("/rpc/reserve_checkout")) {
          return response(true);
        }
        if (url.endsWith("/users/me")) {
          return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
        }
        if (url.includes("/rest/v1/billing_intents")) {
          return response(intent);
        }
        throw new Error("Unexpected request");
      }),
    );
    expect((await handleBilling(req("checkout", { plan_id: intent.plan_id }), env())).status).toBe(
      409,
    );
    expect(urls.some((url) => url.endsWith("/preapproval"))).toBe(false);
  });
  it("cancelamento exige confirmação e filtra o dono antes de chamar PUT", async () => {
    const urls: Array<string> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.includes("/auth/v1/user")) {
          return response({ id: user });
        }
        if (url.endsWith("/rpc/reserve_checkout")) {
          return response(true);
        }
        if (url.endsWith("/users/me")) {
          return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
        }
        if (url.includes("/rest/v1/billing_intents")) {
          return response({ message: "not found" }, 406);
        }
        throw new Error("Unexpected request");
      }),
    );
    expect(
      (await handleBilling(req("cancel", { intent_id: intent.id, confirm: true }), env())).status,
    ).toBe(404);
    expect(urls.find((url) => url.includes("billing_intents"))).toContain("user_id=eq." + user);
    expect(urls.some((url) => url.includes("/preapproval/"))).toBe(false);
  });

  it("cancela somente após confirmar estado canônico e persiste cancelamento", async () => {
    let cancelled = false;
    const calls: Array<{ url: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input);
        const body = options?.body ? JSON.parse(String(options.body)) : null;
        calls.push({ url, body });
        if (url.includes("/auth/v1/user")) {
          return response({ id: user });
        }
        if (url.endsWith("/rpc/reserve_checkout")) {
          return response(true);
        }
        if (url.endsWith("/users/me")) {
          return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
        }
        if (url.includes("/rest/v1/billing_intents")) {
          return response({ ...intent, provider_subscription_id: "sub-1", state: "authorized" });
        }
        if (url.endsWith("/preapproval/sub-1")) {
          if (options?.method === "PUT") {
            cancelled = true;
            expect(body).toEqual({ status: "cancelled" });
          }
          return response({
            ...sub,
            status: cancelled ? "cancelled" : "authorized",
            version: cancelled ? 2 : 1,
          });
        }
        if (url.endsWith("/rpc/apply_mp_event")) {
          return response(null);
        }
        throw new Error("Unexpected request");
      }),
    );
    const result = await handleBilling(
      req("cancel", { intent_id: intent.id, confirm: true }),
      env(),
    );
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ cancelled: true, test_mode: true });
    expect(calls.find((c) => c.url.endsWith("/rpc/apply_mp_event"))?.body).toMatchObject({
      p_status: "cancelled",
      p_version: 2,
    });
  });
  it("webhook de fatura reconsulta pagamento antes de persistir aprovação", async () => {
    const now = new Date().toISOString();
    let applied: unknown;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/users/me")) {
          return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
        }
        if (url.endsWith("/authorized_payments/invoice-1")) {
          return response({
            preapproval_id: "sub-1",
            payment: { id: 7 },
            currency_id: "BRL",
            transaction_amount: 24.5,
            debit_date: now,
          });
        }
        if (url.endsWith("/preapproval/sub-1")) {
          return response(sub);
        }
        if (url.includes("/rest/v1/billing_intents")) {
          return response(intent);
        }
        if (url.endsWith("/v1/payments/7")) {
          return response({
            id: 7,
            status: "approved",
            live_mode: false,
            collector_id: 42,
            currency_id: "BRL",
            transaction_amount: 24.5,
            date_last_updated: now,
          });
        }
        if (url.endsWith("/rpc/apply_mp_event")) {
          applied = JSON.parse(String(options?.body));
          return response(null);
        }
        throw new Error("Unexpected request");
      }),
    );
    expect(
      (await handleBilling(await webhook("subscription_authorized_payment", "invoice-1"), env()))
        .status,
    ).toBe(200);
    expect(applied).toMatchObject({
      p_intent: intent.id,
      p_subscription: "sub-1",
      p_payment: { id: "7", status: "approved" },
    });
  });
});

const liveConfig = {
  BASE_BILLING_MODE: "production",
  MP_SELLER_ID: "42",
  MP_TEST_BUYER_EMAIL: "",
  BASE_BILLING_TEST_USER_ID: "",
};
const liveUser = "00000000-0000-4000-a000-000000000002";
const liveIntent = {
  ...intent,
  user_id: liveUser,
  billing_mode: "production",
  price_cents: 9700,
  interval: "year",
};
const liveSub = {
  ...sub,
  auto_recurring: { ...sub.auto_recurring, frequency: 12, transaction_amount: 97 },
};
const liveAuth = {
  id: liveUser,
  email: "member@example.com",
  email_confirmed_at: "2026-12-01T12:00:00Z",
};
describe("Production billing boundaries", () => {
  it("recognizes production credentials separately from opening checkout", async () => {
    const closed = await handleBilling(req("status"), env(liveConfig));
    expect(await closed.json()).toMatchObject({
      configured: true,
      test_mode: false,
      checkout_enabled: false,
    });
    const open = await handleBilling(
      req("status"),
      env({ ...liveConfig, BASE_BILLING_ENABLED: "true" }),
    );
    expect(await open.json()).toMatchObject({ checkout_enabled: true });
  });
  it("does not create an intent or contact Mercado Pago while new checkout is disabled", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        return response(liveAuth);
      }),
    );
    expect(
      (await handleBilling(req("checkout", { plan_id: intent.plan_id }), env(liveConfig))).status,
    ).toBe(503);
    expect(urls.every((url) => url.includes("/auth/v1/user"))).toBe(true);
  });
  it("uses a confirmed member, database annual price, and production-stamped intent", async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> | null }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input),
          method = options?.method ?? "GET",
          body = options?.body ? JSON.parse(String(options.body)) : null;
        calls.push({ url, body });
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.endsWith("/rpc/reserve_checkout")) return response(true);
        if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
        if (url.includes("/rest/v1/plans"))
          return response({
            id: intent.plan_id,
            name: "Clube BASE Anual",
            price_cents: 9700,
            interval: "year",
            currency: "brl",
          });
        if (url.includes("/rest/v1/billing_intents") && method === "GET") return response(null);
        if (url.includes("/rest/v1/billing_intents") && method === "POST")
          return response(liveIntent);
        if (url.includes("/rest/v1/billing_intents") && method === "PATCH")
          return new Response(null, { status: 204 });
        if (url.endsWith("/preapproval"))
          return response({
            ...liveSub,
            status: "pending",
            init_point:
              "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=sub-1",
          });
        throw Error("Unexpected request");
      }),
    );
    const result = await handleBilling(
      req("checkout", {
        plan_id: intent.plan_id,
        price_cents: 1,
        payer_email: "attacker@example.com",
      }),
      env({ ...liveConfig, BASE_BILLING_ENABLED: "true" }),
    );
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ test_mode: false });
    expect(calls.find((c) => c.url.endsWith("/preapproval"))?.body).toMatchObject({
      payer_email: liveAuth.email,
      auto_recurring: { frequency: 12, transaction_amount: 97 },
    });
    expect(calls.find((c) => c.url.includes("billing_intents") && c.body)?.body).toMatchObject({
      billing_mode: "production",
      user_id: liveUser,
      price_cents: 9700,
    });
  });
  it("refuses an unconfirmed member before any provider call", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => response({ ...liveAuth, email_confirmed_at: null })),
    );
    expect(
      (
        await handleBilling(
          req("checkout", { plan_id: intent.plan_id }),
          env({ ...liveConfig, BASE_BILLING_ENABLED: "true" }),
        )
      ).status,
    ).toBe(403);
  });
  it("refuses signed sandbox events in production without reading payment APIs", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect((await handleBilling(await webhook(), env(liveConfig))).status).toBe(502);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("accepts live subscription events but does not invent an approved payment", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input);
        calls.push({ url, body: options?.body ? JSON.parse(String(options.body)) : null });
        if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
        if (url.includes("/preapproval/")) return response(liveSub);
        if (url.includes("/billing_intents")) return response(liveIntent);
        if (url.endsWith("/rpc/apply_mp_event")) return response(null);
        throw Error("Unexpected request");
      }),
    );
    expect(
      (
        await handleBilling(
          await webhook("subscription_preapproval", "sub-1", true),
          env(liveConfig),
        )
      ).status,
    ).toBe(200);
    expect(calls.find((c) => c.url.endsWith("/rpc/apply_mp_event"))?.body).toMatchObject({
      p_mode: "production",
      p_payment: null,
    });
  });
  it("rejects an event tied to a sandbox intent even with valid live signature", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
        if (url.includes("/preapproval/")) return response(liveSub);
        if (url.includes("/billing_intents"))
          return response({ ...liveIntent, billing_mode: "test" });
        throw Error("Unexpected request");
      }),
    );
    expect(
      (
        await handleBilling(
          await webhook("subscription_preapproval", "sub-1", true),
          env(liveConfig),
        )
      ).status,
    ).toBe(502);
    expect(urls.some((url) => url.includes("apply_mp_event"))).toBe(false);
  });
  it("does not expose connection verification to a non-admin member", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        return response(url.includes("/auth/") ? liveAuth : []);
      }),
    );
    expect((await handleBilling(req("verify"), env(liveConfig))).status).toBe(403);
    expect(urls.some((u) => u.includes("mercadopago.com"))).toBe(false);
  });
});

describe("Production operations with checkout closed", () => {
  it("lets an administrator verify the receiver without creating a subscription", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.includes("/rest/v1/user_roles")) return response([{ role: "admin" }]);
        if (url.endsWith("/rpc/reserve_checkout")) return response(true);
        if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
        throw Error("Unexpected request");
      }),
    );
    const result = await handleBilling(req("verify"), env(liveConfig));
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({
      verified: true,
      test_mode: false,
      checkout_enabled: false,
    });
    expect(urls.some((u) => u.includes("preapproval"))).toBe(false);
  });
  it("keeps cancellation available when new production checkout is disabled", async () => {
    let cancelled = false;
    const calls: Array<{ url: string; method: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input),
          method = options?.method ?? "GET";
        calls.push({ url, method, body: options?.body ? JSON.parse(String(options.body)) : null });
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.endsWith("/rpc/reserve_checkout")) return response(true);
        if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
        if (url.includes("/rest/v1/billing_intents"))
          return response({ ...liveIntent, provider_subscription_id: "sub-1" });
        if (url.endsWith("/preapproval/sub-1")) {
          if (method === "PUT") cancelled = true;
          return response({
            ...liveSub,
            status: cancelled ? "cancelled" : "authorized",
            version: cancelled ? 2 : 1,
          });
        }
        if (url.endsWith("/rpc/apply_mp_event")) return response(null);
        throw Error("Unexpected request");
      }),
    );
    const result = await handleBilling(
      req("cancel", { intent_id: liveIntent.id, confirm: true }),
      env(liveConfig),
    );
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ cancelled: true, test_mode: false });
    expect(calls.filter((c) => c.method === "PUT")).toHaveLength(1);
    expect(calls.find((c) => c.url.endsWith("apply_mp_event"))?.body).toMatchObject({
      p_mode: "production",
      p_status: "cancelled",
    });
  });
});

describe("Coupon checkout and validation window", () => {
  const offer = {
    plan_id: intent.plan_id,
    name: "Clube BASE Anual",
    interval: "year",
    price_cents: 194,
    base_price_cents: 9700,
    discount_percent: 98,
    coupon_code: "VALIDA98",
  };
  it("quotes only server values for authenticated users without creating a subscription", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input),
          body = options?.body ? JSON.parse(String(options.body)) : null;
        calls.push({ url, body });
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.endsWith("/rpc/reserve_billing_quote")) return response(true);
        if (url.endsWith("/rpc/quote_billing_plan")) return response(offer);
        throw Error("Unexpected call");
      }),
    );
    const result = await handleBilling(
      req("quote", {
        plan_id: intent.plan_id,
        coupon_code: " valida98 ",
        price_cents: 1,
        user_id: user,
      }),
      env(liveConfig),
    );
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      price_cents: 194,
      discount_percent: 98,
      test_mode: false,
    });
    expect(calls.find((c) => c.url.endsWith("/rpc/quote_billing_plan"))?.body).toEqual({
      p_user: liveUser,
      p_plan: intent.plan_id,
      p_code: "VALIDA98",
      p_mode: "production",
    });
    expect(calls.some((c) => c.url.includes("api.mercadopago"))).toBe(false);
  });
  it("rejects unavailable coupons instead of falling back to full price", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.endsWith("/rpc/reserve_billing_quote")) return response(true);
        if (url.endsWith("/rpc/quote_billing_plan"))
          return response({ message: "Coupon unavailable" }, 400);
        if (url.includes("/rest/v1/billing_coupons")) return response(null);
        throw Error("Unexpected call");
      }),
    );
    expect(
      (
        await handleBilling(
          req("quote", { plan_id: intent.plan_id, coupon_code: "EXPIRED" }),
          env(liveConfig),
        )
      ).status,
    ).toBe(400);
  });
  it("throttles coupon guesses separately from checkout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.endsWith("/rpc/reserve_billing_quote")) return response(false);
        throw Error("Unexpected call");
      }),
    );
    expect(
      (
        await handleBilling(
          req("quote", { plan_id: intent.plan_id, coupon_code: "VALIDA98" }),
          env(liveConfig),
        )
      ).status,
    ).toBe(429);
  });
  it("creates the provider checkout from the atomic discounted snapshot, never from full plan price", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input),
          method = options?.method ?? "GET",
          body = options?.body ? JSON.parse(String(options.body)) : null;
        calls.push({ url, body });
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.endsWith("/rpc/reserve_checkout")) return response(true);
        if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
        if (url.includes("/rest/v1/plans"))
          return response({
            id: intent.plan_id,
            name: "Clube BASE Anual",
            price_cents: 9700,
            interval: "year",
            currency: "brl",
          });
        if (url.includes("/rest/v1/billing_intents") && method === "GET") return response(null);
        if (url.endsWith("/rpc/create_coupon_billing_intent"))
          return response({ ...liveIntent, price_cents: 194, coupon_code: "VALIDA98" });
        if (url.includes("/rest/v1/billing_intents") && method === "PATCH")
          return new Response(null, { status: 204 });
        if (url.endsWith("/preapproval"))
          return response({
            ...liveSub,
            status: "pending",
            auto_recurring: { ...liveSub.auto_recurring, transaction_amount: 1.94 },
            init_point:
              "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=sub-1",
          });
        throw Error("Unexpected call");
      }),
    );
    const result = await handleBilling(
      req("checkout", {
        plan_id: intent.plan_id,
        coupon_code: "VALIDA98",
        expected_price_cents: 194,
        percent_off: 99,
        price_cents: 1,
      }),
      env({ ...liveConfig, BASE_BILLING_ENABLED: "true" }),
    );
    expect(result.status).toBe(200);
    expect(calls.find((c) => c.url.endsWith("/rpc/create_coupon_billing_intent"))?.body).toEqual({
      p_user: liveUser,
      p_plan: intent.plan_id,
      p_code: "VALIDA98",
      p_mode: "production",
      p_expected_price: 194,
    });
    expect(calls.find((c) => c.url.endsWith("/preapproval"))?.body).toMatchObject({
      auto_recurring: { transaction_amount: 1.94, frequency: 12 },
    });
    expect(
      calls.some(
        (c) =>
          c.url.includes("/billing_intents") && (c.body as Record<string, unknown>)?.["user_id"],
      ),
    ).toBe(false);
  });
  it("refuses changed or exhausted coupon reservation before provider creation", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/auth/v1/user")) return response(liveAuth);
      if (url.endsWith("/rpc/reserve_checkout")) return response(true);
      if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
      if (url.includes("/rest/v1/plans"))
        return response({
          id: intent.plan_id,
          name: "Clube",
          price_cents: 9700,
          interval: "year",
          currency: "brl",
        });
      if (url.includes("/rest/v1/billing_intents")) return response(null);
      if (url.endsWith("/rpc/create_coupon_billing_intent"))
        return response({ message: "Quote changed" }, 400);
      throw Error("Unexpected call");
    });
    vi.stubGlobal("fetch", fetcher);
    expect(
      (
        await handleBilling(
          req("checkout", {
            plan_id: intent.plan_id,
            coupon_code: "VALIDA98",
            expected_price_cents: 1,
          }),
          env({ ...liveConfig, BASE_BILLING_ENABLED: "true" }),
        )
      ).status,
    ).toBe(409);
    expect(fetcher.mock.calls.some((c) => String(c[0]).endsWith("/preapproval"))).toBe(false);
  });
  it("refuses another account during the controlled production validation window", async () => {
    const fetcher = vi.fn(async () => response(liveAuth));
    vi.stubGlobal("fetch", fetcher);
    expect(
      (
        await handleBilling(
          req("checkout", { plan_id: intent.plan_id }),
          env({
            ...liveConfig,
            BASE_BILLING_ENABLED: "true",
            BASE_BILLING_VALIDATION_USER_ID: user,
          }),
        )
      ).status,
    ).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

describe("Administrative creation recovery", () => {
  it("recovers only the existing validated subscription without another provider POST", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
        const url = String(input),
          method = options?.method ?? "GET";
        calls.push({ url, method });
        if (url.includes("/auth/v1/user")) return response(liveAuth);
        if (url.includes("/rest/v1/user_roles")) return response([{ role: "admin" }]);
        if (url.endsWith("/rpc/reserve_checkout")) return response(true);
        if (url.endsWith("/users/me")) return response({ id: 42, site_id: "MLB", tags: [] });
        if (url.includes("/rest/v1/billing_intents") && method === "GET")
          return response(liveIntent);
        if (url.includes("/preapproval/search?"))
          return response({
            paging: { total: 1 },
            results: [{ id: "sub-1", external_reference: intent.id }],
          });
        if (url.endsWith("/preapproval/sub-1"))
          return response({
            ...liveSub,
            version: undefined,
            last_modified: "2026-12-04T17:04:11.000Z",
            status: "pending",
            init_point:
              "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=sub-1",
          });
        if (url.includes("/rest/v1/billing_intents") && method === "PATCH")
          return new Response(null, { status: 204 });
        throw Error("Unexpected request");
      }),
    );
    const result = await handleBilling(req("inspect"), env(liveConfig));
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ inspection: "recovered" });
    expect(calls.some((c) => c.url.includes("api.mercadopago.com") && c.method !== "GET")).toBe(
      false,
    );
  });
});

describe("Pix: autenticação e criação protegida", () => {
  it("não ativa Pix sem flag e rejeita CPF antes da reserva", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith("/auth/v1/user"))
        return response({
          id: user,
          email: "buyer@example.invalid",
          email_confirmed_at: new Date().toISOString(),
        });
      throw new Error("Unexpected request");
    });
    vi.stubGlobal("fetch", fetcher);
    expect((await handleBilling(req("pix-create"), env())).status).toBe(503);
    expect(
      (
        await handleBilling(
          req("pix-create", {
            plan_id: intent.plan_id,
            expected_price_cents: 194,
            cpf: "11111111111",
            coupon_code: "FIXTURE98",
          }),
          env({ BASE_PIX_ENABLED: "true", BASE_BILLING_ENABLED: "true" }),
        )
      ).status,
    ).toBe(400);
    expect(fetcher.mock.calls.every(([url]) => String(url).endsWith("/auth/v1/user"))).toBe(true);
  });
  it("pedido de outra conta não chega ao Mercado Pago", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        calls.push(url);
        if (url.endsWith("/auth/v1/user")) return response({ id: user });
        if (url.includes("/rest/v1/pix_orders")) return response({ message: "not found" }, 406);
        throw new Error("Unexpected request");
      }),
    );
    expect((await handleBilling(req("pix-status", { order_id: intent.id }), env())).status).toBe(
      404,
    );
    expect(calls.some((url) => url.includes("user_id=eq." + user))).toBe(true);
    expect(calls.some((url) => url.includes("api.mercadopago.com"))).toBe(false);
  });
  it("reserva usa usuário autenticado e retry usa mesma chave de idempotência", async () => {
    const order = {
      id: intent.id,
      user_id: user,
      plan_id: intent.plan_id,
      billing_mode: "test",
      name: "Clube",
      price_cents: 194,
      state: "creating",
      provider_payment_id: null,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
      source_intent_id: null,
      coupon_code: "FIXTURE98",
      period_end: null,
    };
    const payment = {
      id: 123,
      external_reference: "pix:" + order.id,
      collector_id: 42,
      payment_method_id: "pix",
      currency_id: "BRL",
      live_mode: false,
      transaction_amount: 1.94,
      status: "pending",
      date_last_updated: new Date().toISOString(),
      date_approved: null,
      point_of_interaction: { transaction_data: { qr_code: "000201" } },
    };
    const calls: Array<{ url: string; init?: RequestInit | undefined }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({ url, init });
        if (url.endsWith("/auth/v1/user"))
          return response({ id: user, email: "buyer@example.invalid" });
        if (url.endsWith("/users/me"))
          return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
        if (url.endsWith("/rpc/reserve_checkout")) return response(true);
        if (url.endsWith("/rpc/reserve_pix_order")) return response(order);
        if (url.includes("/v1/payments/search"))
          return response({ paging: { total: 0 }, results: [] });
        if (url.endsWith("/v1/payments")) return response(payment, 201);
        if (url.includes("/rest/v1/pix_orders"))
          return response({ ...order, state: "pending", provider_payment_id: "123" });
        if (url.endsWith("/rpc/apply_pix_payment")) return response(null);
        throw new Error("Unexpected request " + url);
      }),
    );
    const body = {
      plan_id: intent.plan_id,
      user_id: "wrong",
      expected_price_cents: 194,
      cpf: "52998224725",
      coupon_code: "FIXTURE98",
    };
    for (let i = 0; i < 2; i++)
      expect(
        (
          await handleBilling(
            req("pix-create", body),
            env({ BASE_PIX_ENABLED: "true", BASE_BILLING_ENABLED: "true" }),
          )
        ).status,
      ).toBe(200);
    expect(
      JSON.parse(String(calls.find((c) => c.url.endsWith("/rpc/reserve_pix_order"))?.init?.body)),
    ).toMatchObject({ p_user: user, p_expected_price: 194 });
    const posts = calls.filter((c) => c.url.endsWith("/v1/payments"));
    expect(posts).toHaveLength(2);
    expect(posts.map((c) => new Headers(c.init?.headers).get("X-Idempotency-Key"))).toEqual([
      order.id,
      order.id,
    ]);
    expect(
      calls
        .filter((c) => c.url.includes("/rest/v1/") || c.url.includes("/rpc/"))
        .every((c) => !String(c.init?.body).includes("52998224725")),
    ).toBe(true);
  });
});

it("never exposes an Access Token placed in the Public Key setting", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  const response = await handleBilling(
    req("status"),
    env({
      BASE_PURCHASE_ENABLED: "true",
      BASE_ACCESS_EMAIL_READY: "true",
      BASE_CARD_ENABLED: "true",
      MP_PUBLIC_KEY: "APP_USR-123456789-SECRET-12345",
    }),
  );
  const body = await response.json();
  expect(body.public_key).toBeNull();
  expect(body.card_enabled).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
});
it("does not cancel an authorized subscription when only closing an unpaid checkout", async () => {
  const calls: Array<{ url: string; method: string }> = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, method: init?.method ?? "GET" });
      if (url.endsWith("/auth/v1/user")) return response({ id: user });
      if (url.endsWith("/rpc/reserve_checkout")) return response(true);
      if (url.endsWith("/users/me"))
        return response({ id: 42, site_id: "MLB", tags: ["test_user"] });
      if (url.includes("/rest/v1/billing_intents"))
        return response({ ...intent, provider_subscription_id: "sub-1", state: "pending" });
      if (url.endsWith("/preapproval/sub-1")) return response(sub);
      throw new Error("Unexpected request");
    }),
  );
  const result = await handleBilling(
    req("cancel", { intent_id: intent.id, confirm: true, pending_only: true }),
    env(),
  );
  expect(result.status).toBe(409);
  expect(calls.some((call) => call.method === "PUT")).toBe(false);
});
