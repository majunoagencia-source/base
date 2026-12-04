import { subscriptionVersion } from "../../edge/base-billing/mercado-pago";
// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { limitedBody, verifyMercadoPagoSignature } from "../../edge/base-billing/signature";
import { MercadoPago, cents, checkoutUrl, periodEnd } from "../../edge/base-billing/mercado-pago";
afterEach(() => vi.unstubAllGlobals());
async function sign(manifest: string) {
  vi.stubGlobal("crypto", webcrypto);
  const key = await webcrypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("mp-secret"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await webcrypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
describe("Webhook Mercado Pago", () => {
  it("valida manifesto e vincula recurso e request-id", async () => {
    const hash = await sign("id:abc123;request-id:req-1;ts:1704908010;");
    const header = "ts=1704908010,v1=" + hash;
    expect(
      await verifyMercadoPagoSignature("ABC123", "req-1", header, "mp-secret", 1_704_908_011),
    ).toBe(true);
    expect(
      await verifyMercadoPagoSignature("abc124", "req-1", header, "mp-secret", 1_704_908_011),
    ).toBe(false);
    expect(
      await verifyMercadoPagoSignature("abc123", "req-2", header, "mp-secret", 1_704_908_011),
    ).toBe(false);
    expect(
      await verifyMercadoPagoSignature("abc123", "req-1", header, "wrong", 1_704_908_011),
    ).toBe(false);
  });
  it("recusa replay, datas futuras, delimitadores e cabeçalhos ambíguos", async () => {
    const hash = await sign("id:123;request-id:req-1;ts:1704908010;");
    const h = "ts=1704908010,v1=" + hash;
    for (const now of [1_704_908_400, 1_704_907_600]) {
      expect(await verifyMercadoPagoSignature("123", "req-1", h, "mp-secret", now)).toBe(false);
    }
    for (const bad of [h + ",ts=1704908010", h + ",v1=" + hash, "ts=abc,v1=" + hash]) {
      expect(await verifyMercadoPagoSignature("123", "req-1", bad, "mp-secret", 1704908011)).toBe(
        false,
      );
    }
    expect(
      await verifyMercadoPagoSignature(
        "123;request-id:bad",
        "req-1",
        h,
        "mp-secret",
        1_704_908_011,
      ),
    ).toBe(false);
    expect(await verifyMercadoPagoSignature("123", "", h, "mp-secret", 1_704_908_011)).toBe(false);
  });
  it("suporta timestamp em milissegundos sem alterar o texto assinado", async () => {
    const hash = await sign("id:123;request-id:r;ts:1704908010000;");
    expect(
      await verifyMercadoPagoSignature(
        "123",
        "r",
        "ts=1704908010000,v1=" + hash,
        "mp-secret",
        1_704_908_011,
      ),
    ).toBe(true);
  });
  it("limita payload real mesmo sem Content-Length", async () => {
    await expect(
      limitedBody(new Request("https://example.invalid", { method: "POST", body: "grande" }), 3),
    ).rejects.toThrow("Payload too large");
  });
});
const terms = {
  id: "00000000-0000-4000-a000-000000000010",
  price_cents: 2450,
  interval: "month" as const,
};
const sub = {
  collector_id: 42,
  external_reference: terms.id,
  auto_recurring: {
    currency_id: "BRL",
    transaction_amount: "24.50",
    frequency: 1,
    frequency_type: "months",
  },
};
const invoice = {
  preapproval_id: "sub-1",
  currency_id: "BRL",
  transaction_amount: 24.5,
  debit_date: "2026-01-31T12:00:00Z",
  payment: { id: 7 },
};
const payment = {
  id: 7,
  live_mode: false,
  collector_id: 42,
  currency_id: "BRL",
  transaction_amount: 24.5,
  date_last_updated: "2026-01-31T12:00:00Z",
  status: "approved",
};
describe("Adaptador Mercado Pago", () => {
  it("valida moeda, valor e calendário", () => {
    expect(cents("24.50")).toBe(2450);
    for (const amount of [-1, 0, "1e3", "1.001", null, Infinity]) {
      expect(() => cents(amount)).toThrow();
    }
    expect(periodEnd("2026-01-31T12:00:00Z", "month")).toBe("2026-02-28T12:00:00.000Z");
    expect(periodEnd("2024-02-29T12:00:00Z", "year")).toBe("2025-02-28T12:00:00.000Z");
  });
  it("somente permite checkout HTTPS brasileiro vinculado à assinatura", () => {
    expect(
      checkoutUrl("https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=s1", "s1"),
    ).toContain("mercadopago.com.br");
    for (const url of [
      "https://www.mercadopago.com.br.evil.invalid/subscriptions/checkout?preapproval_id=s1",
      "http://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=s1",
      "https://evil@www.mercadopago.com.br/subscriptions/checkout?preapproval_id=s1",
      "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=s2",
      "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=s1&preapproval_id=s2",
    ]) {
      expect(() => checkoutUrl(url, "s1")).toThrow();
    }
  });
  it("cria assinatura pendente com valor no servidor, sem cartão ou plano Stripe", async () => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(new Response('{"id":"s1"}'));
    const mp = new MercadoPago("secret", "42", transport);
    await mp.create(
      { ...terms, interval: "year" },
      "Clube",
      "buyer@testuser.com",
      "https://base.example",
    );
    const [url, options] = transport.mock.calls[0]!;
    expect(url).toBe("https://api.mercadopago.com/preapproval");
    expect(JSON.parse(String(options?.body))).toEqual({
      reason: "Clube",
      external_reference: terms.id,
      payer_email: "buyer@testuser.com",
      auto_recurring: {
        frequency: 12,
        frequency_type: "months",
        transaction_amount: 24.5,
        currency_id: "BRL",
      },
      back_url: "https://base.example/clube?retorno=pagamento",
      status: "pending",
    });
    expect(options?.redirect).toBe("error");
  });
  it("recusa vendedor real, outro vendedor e outro país", async () => {
    for (const user of [
      { id: 42, site_id: "MLB", tags: [] },
      { id: 43, site_id: "MLB", tags: ["test_user"] },
      { id: 42, site_id: "MLA", tags: ["test_user"] },
    ]) {
      const mp = new MercadoPago(
        "APP_USR-test",
        "42",
        vi.fn().mockResolvedValue(new Response(JSON.stringify(user))),
      );
      await expect(mp.verifyTestSeller()).rejects.toThrow("Test seller required");
    }
    const mp = new MercadoPago(
      "APP_USR-test",
      "42",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ id: 42, site_id: "MLB", tags: ["test_user"] })),
        ),
    );
    await expect(mp.verifyTestSeller()).resolves.toBeUndefined();
  });
  it("recusa termos alterados e período experimental", () => {
    const mp = new MercadoPago("secret", "42");
    expect(() => {
      mp.validateSubscription(sub, terms);
    }).not.toThrow();
    for (const change of [
      { collector_id: 43 },
      { external_reference: "someone" },
      { auto_recurring: { ...sub.auto_recurring, frequency: 12 } },
      { auto_recurring: { ...sub.auto_recurring, free_trial: { frequency: 1 } } },
    ]) {
      expect(() => {
        mp.validateSubscription({ ...sub, ...change }, terms);
      }).toThrow();
    }
  });
  it("vincula fatura e pagamento canônico; recusa cobrança real, valor e propriedade divergentes", () => {
    const mp = new MercadoPago("secret", "42");
    expect(mp.validatePayment(payment, invoice, terms, "sub-1").period_end).toBe(
      "2026-02-28T12:00:00.000Z",
    );
    for (const change of [
      { live_mode: true },
      { collector_id: 43 },
      { currency_id: "USD" },
      { transaction_amount: 25 },
      { id: 8 },
      { date_last_updated: "invalid" },
    ]) {
      expect(() =>
        mp.validatePayment({ ...payment, ...change }, invoice, terms, "sub-1"),
      ).toThrow();
    }
    expect(() =>
      mp.validatePayment(payment, { ...invoice, preapproval_id: "other" }, terms, "sub-1"),
    ).toThrow();
  });
  it("preserva status recusado/estornado para revogar acesso no banco", () => {
    const mp = new MercadoPago("secret", "42");
    for (const status of ["pending", "rejected", "refunded", "charged_back"]) {
      expect(mp.validatePayment({ ...payment, status }, invoice, terms, "sub-1").status).toBe(
        status,
      );
    }
  });
  it("não segue redirecionamentos, não aceita paths externos nem vaza resposta de erro", async () => {
    const mp = new MercadoPago(
      "secret",
      "42",
      vi.fn().mockResolvedValue(new Response("secret-error", { status: 401 })),
    );
    await expect(mp.request("/users/me")).rejects.toThrow("Provider unavailable");
    await expect(mp.request("https://evil.invalid")).rejects.toThrow("Invalid provider path");
  });
});

describe("Production merchant and payment validation", () => {
  it("requires the real configured Brazilian merchant, not a test seller", async () => {
    for (const valid of [true, false]) {
      const mp = new MercadoPago(
        "secret",
        "42",
        vi
          .fn()
          .mockResolvedValue(
            new Response(
              JSON.stringify({ id: 42, site_id: "MLB", tags: valid ? [] : ["test_user"] }),
            ),
          ),
        "production",
      );
      if (valid) await expect(mp.verifySeller()).resolves.toMatchObject({ id: 42, site_id: "MLB" });
      else await expect(mp.verifySeller()).rejects.toThrow("Production seller required");
    }
  });
  it("requires live canonical payments and preserves yearly entitlement dates", () => {
    const mp = new MercadoPago("secret", "42", fetch, "production");
    expect(() => mp.validatePayment(payment, invoice, terms, "sub-1")).toThrow("Payment mismatch");
    expect(
      mp.validatePayment(
        { ...payment, live_mode: true },
        invoice,
        { ...terms, interval: "year" },
        "sub-1",
      ).period_end,
    ).toBe("2027-01-31T12:00:00.000Z");
  });
});

describe("Recovery search", () => {
  const json = (data: unknown) =>
    new Response(JSON.stringify(data), { headers: { "content-type": "application/json" } });
  it("finds only an exact external reference without creating a subscription", async () => {
    const transport = vi.fn(async () =>
      json({
        paging: { total: 2 },
        results: [
          { id: "other", external_reference: "other" },
          { id: "target", external_reference: "wanted" },
        ],
      }),
    );
    expect(
      await new MercadoPago("secret", "42", transport).findByReference("wanted"),
    ).toMatchObject({ id: "target" });
    expect(transport.mock.calls).toHaveLength(1);
  });
  it("does not treat partial or ambiguous results as absence", async () => {
    await expect(
      new MercadoPago("secret", "42", async () =>
        json({ paging: { total: 101 }, results: [] }),
      ).findByReference("wanted"),
    ).rejects.toThrow("incomplete");
    await expect(
      new MercadoPago("secret", "42", async () =>
        json({
          paging: { total: 2 },
          results: [{ external_reference: "wanted" }, { external_reference: "wanted" }],
        }),
      ).findByReference("wanted"),
    ).rejects.toThrow("Ambiguous");
  });
  it("returns absence only after a complete scan", async () => {
    expect(
      await new MercadoPago("secret", "42", async () =>
        json({ paging: { total: 0 }, results: [] }),
      ).findByReference("wanted"),
    ).toBeNull();
  });
});

describe("Canonical subscription revision", () => {
  it("uses canonical last_modified when the real response has no version", () => {
    expect(subscriptionVersion({ last_modified: "2026-12-04T17:04:11.000Z" })).toBe(
      Date.parse("2026-12-04T17:04:11.000Z"),
    );
    expect(subscriptionVersion({ version: "12" })).toBe(12);
  });
  it("never invents a revision from arrival time or an invalid date", () => {
    expect(() => subscriptionVersion({})).toThrow();
    expect(() => subscriptionVersion({ last_modified: "invalid", version: 2 })).toThrow();
  });
});
