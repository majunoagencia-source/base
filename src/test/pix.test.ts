// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createPix,
  findPixPayment,
  pixDisplay,
  validatePixPayment,
  validCpf,
  type PixOrder,
} from "../../edge/base-billing/pix";
import { MercadoPago } from "../../edge/base-billing/mercado-pago";
const order: PixOrder = {
  id: "00000000-0000-4000-a000-000000000100",
  user_id: "00000000-0000-4000-a000-000000000001",
  plan_id: "00000000-0000-4000-a000-000000000010",
  billing_mode: "production",
  name: "Clube anual",
  price_cents: 194,
  state: "creating",
  provider_payment_id: null,
  expires_at: "2026-12-05T20:00:00.123456+00:00",
  created_at: "2026-12-04T20:00:00Z",
  source_intent_id: null,
  coupon_code: "FIXTURE98",
  period_end: null,
};
const now = Date.parse("2026-12-04T20:01:00Z");
const canonical = {
  id: 123,
  external_reference: "pix:" + order.id,
  collector_id: 42,
  payment_method_id: "pix",
  currency_id: "BRL",
  live_mode: true,
  transaction_amount: 1.94,
  status: "approved",
  date_last_updated: "2026-12-04T20:01:00Z",
  date_approved: "2026-12-04T20:00:30Z",
};
afterEach(() => vi.unstubAllGlobals());
describe("Pix canônico e reserva idempotente", () => {
  it("valida CPF e rejeita sequências e dígitos incorretos", () => {
    expect(validCpf("529.982.247-25")).toBe(true);
    for (const cpf of ["11111111111", "52998224724", "", "5299822472a"])
      expect(validCpf(cpf)).toBe(false);
  });
  it("confere vendedor, ambiente, pedido, valor e meio antes de persistir", () => {
    expect(validatePixPayment(canonical, order, "42", now)).toMatchObject({
      id: "123",
      status: "approved",
      modified: now,
    });
    for (const patch of [
      { collector_id: 43 },
      { live_mode: false },
      { currency_id: "USD" },
      { payment_method_id: "credit_card" },
      { external_reference: "pix:other" },
      { transaction_amount: 97 },
      { id: "../123" },
      { date_approved: null },
      { date_last_updated: "invalid" },
      { date_approved: "2027-01-01T00:00:00Z" },
    ])
      expect(() => validatePixPayment({ ...canonical, ...patch }, order, "42", now)).toThrow();
    expect(() =>
      validatePixPayment(canonical, { ...order, provider_payment_id: "124" }, "42", now),
    ).toThrow();
  });
  it("estorno parcial revoga aprovação e pendente não exige data de aprovação", () => {
    expect(
      validatePixPayment({ ...canonical, transaction_amount_refunded: 0.01 }, order, "42", now)
        .status,
    ).toBe("partially_refunded");
    expect(
      validatePixPayment({ ...canonical, status: "pending", date_approved: null }, order, "42", now)
        .status,
    ).toBe("pending");
  });
  it("envia preço reservado e chave do pedido; não devolve CPF em metadados", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: 123 }), { status: 201 }));
    vi.stubGlobal("fetch", fetcher);
    await createPix(
      new MercadoPago("secret", "42", fetch, "production"),
      order,
      "buyer@example.invalid",
      "529.982.247-25",
      "https://db.example/webhook",
    );
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.mercadopago.com/v1/payments");
    expect(new Headers(init.headers).get("X-Idempotency-Key")).toBe(order.id);
    expect(JSON.parse(String(init.body))).toMatchObject({
      transaction_amount: 1.94,
      payment_method_id: "pix",
      external_reference: "pix:" + order.id,
      date_of_expiration: "2026-12-05T20:00:00.123Z",
      payer: { identification: { type: "CPF", number: "52998224725" } },
    });
  });
  it("não cria com CPF inválido e pesquisa apenas retorna um pagamento canônico", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const mp = new MercadoPago("secret", "42", fetch, "production");
    await expect(
      createPix(mp, order, "buyer@example.invalid", "11111111111", "https://db.example"),
    ).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValueOnce(
      new Response(JSON.stringify({ paging: { total: 2 }, results: [canonical] })),
    );
    await expect(findPixPayment(mp, order)).rejects.toThrow("incomplete");
    fetcher.mockResolvedValueOnce(
      new Response(JSON.stringify({ paging: { total: 2 }, results: [canonical, canonical] })),
    );
    await expect(findPixPayment(mp, order)).rejects.toThrow("Ambiguous");
    fetcher
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ paging: { total: 1 }, results: [canonical] })),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(canonical)));
    expect(await findPixPayment(mp, order)).toEqual(canonical);
  });
  it("QR não admite URL externa nem SVG ativo", () => {
    expect(
      pixDisplay({
        point_of_interaction: {
          transaction_data: { qr_code: "000201", qr_code_base64: "iVBORw0KGgo=" },
        },
      }),
    ).toEqual({ qr_code: "000201", qr_image: "data:image/png;base64,iVBORw0KGgo=" });
    for (const image of ["https://evil.invalid/x", "PHN2ZyBvbmxvYWQ9", "iVBOR<script>"])
      expect(
        pixDisplay({ point_of_interaction: { transaction_data: { qr_code_base64: image } } })
          .qr_image,
      ).toBeNull();
  });
});

it("cartão direto exige crédito e uma parcela no registro canônico", () => {
  const card = {
    ...canonical,
    external_reference: "purchase:" + order.id,
    payment_method_id: "visa",
    payment_type_id: "credit_card",
    installments: 1,
  };
  expect(validatePixPayment(card, order, "42", now, "purchase:", "card").status).toBe("approved");
  for (const patch of [
    { installments: 2 },
    { payment_type_id: "account_money" },
    { payment_type_id: "debit_card" },
  ])
    expect(() =>
      validatePixPayment({ ...card, ...patch }, order, "42", now, "purchase:", "card"),
    ).toThrow();
});
