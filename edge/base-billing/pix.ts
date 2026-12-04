import { z } from "zod";
import { cents, MercadoPago } from "./mercado-pago.ts";
import type { SupabaseClient } from "@supabase/supabase-js";

export const pixOrderSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  plan_id: z.uuid(),
  billing_mode: z.enum(["test", "production"]),
  name: z.string(),
  price_cents: z.number().int().min(100),
  state: z.string(),
  provider_payment_id: z.string().nullable(),
  expires_at: z.string(),
  created_at: z.string(),
  source_intent_id: z.string().nullable(),
  coupon_code: z.string().nullable(),
  period_end: z.string().nullable(),
});
export type PixOrder = z.infer<typeof pixOrderSchema>;
const paymentId = z
  .union([z.string().regex(/^\d{1,30}$/), z.number().int().positive().safe()])
  .transform(String);
const states = z.enum([
  "pending",
  "in_process",
  "authorized",
  "approved",
  "rejected",
  "cancelled",
  "refunded",
  "charged_back",
  "in_mediation",
]);
export function validCpf(input: string): boolean {
  const cpf = input.replace(/[.\-\s]/g, "");
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  for (let length = 9; length <= 10; length++) {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(cpf[i]) * (length + 1 - i);
    const digit = (sum * 10) % 11;
    if ((digit === 10 ? 0 : digit) !== Number(cpf[length])) return false;
  }
  return true;
}
function timestamp(value: unknown): number {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(value))
    throw new Error("Invalid payment timestamp");
  const result = Date.parse(value);
  if (!Number.isSafeInteger(result) || result < 0) throw new Error("Invalid payment timestamp");
  return result;
}
export function validatePixPayment(
  payment: Record<string, unknown>,
  order: PixOrder,
  seller: string,
  now = Date.now(),
  referencePrefix = "pix:",
  method: "pix" | "card" = "pix",
) {
  const id = paymentId.parse(payment["id"]);
  if (
    payment["external_reference"] !== referencePrefix + order.id ||
    String(payment["collector_id"]) !== seller ||
    (method === "pix"
      ? payment["payment_method_id"] !== "pix"
      : payment["payment_type_id"] !== "credit_card" || payment["installments"] !== 1) ||
    payment["currency_id"] !== "BRL" ||
    payment["live_mode"] !== (order.billing_mode === "production") ||
    cents(payment["transaction_amount"]) !== order.price_cents ||
    (order.provider_payment_id && order.provider_payment_id !== id)
  )
    throw new Error("Pix payment mismatch");
  let status: string = states.parse(payment["status"]);
  const refunded = payment["transaction_amount_refunded"] ?? 0;
  if (!/^(\d+)(\.\d{1,2})?$/.test(String(refunded))) throw new Error("Invalid refund amount");
  if (Number(refunded) > 0 && status === "approved") status = "partially_refunded";
  const modified = timestamp(payment["date_last_updated"]);
  const approved =
    payment["date_approved"] == null
      ? null
      : new Date(timestamp(payment["date_approved"])).toISOString();
  if (
    modified > now + 300000 ||
    (status === "approved" &&
      (!approved ||
        Date.parse(approved) > now + 300000 ||
        Date.parse(approved) < Date.parse(order.created_at) - 300000))
  )
    throw new Error("Invalid payment time");
  const payer = payment["payer"] as Record<string, unknown> | undefined;
  return {
    id,
    status,
    modified,
    approved,
    customer: payer?.["id"] == null ? "pending" : String(payer["id"]),
  };
}
export function pixDisplay(payment: Record<string, unknown>) {
  const interaction = payment["point_of_interaction"] as Record<string, unknown> | undefined;
  const data = interaction?.["transaction_data"] as Record<string, unknown> | undefined;
  const code =
    typeof data?.["qr_code"] === "string" && data["qr_code"].length <= 10000
      ? data["qr_code"]
      : null;
  const encoded =
    typeof data?.["qr_code_base64"] === "string" &&
    data["qr_code_base64"].length <= 524288 &&
    /^[A-Za-z0-9+/=]+$/.test(data["qr_code_base64"])
      ? data["qr_code_base64"]
      : "";
  const image = encoded.startsWith("iVBOR")
    ? "data:image/png;base64," + encoded
    : encoded.startsWith("/9j/")
      ? "data:image/jpeg;base64," + encoded
      : null;
  return { qr_code: code, qr_image: image };
}
export async function findPixPayment(
  mp: MercadoPago,
  order: PixOrder,
): Promise<Record<string, unknown> | null> {
  const response = await mp.request(
    "/v1/payments/search?external_reference=" +
      encodeURIComponent("pix:" + order.id) +
      "&limit=100&offset=0",
  );
  const page = z
    .object({
      paging: z.object({ total: z.number().int().min(0).max(100) }),
      results: z.array(z.record(z.string(), z.unknown())),
    })
    .parse(response);
  if (page.results.length < page.paging.total) throw new Error("Payment search incomplete");
  const matches = page.results.filter((p) => p["external_reference"] === "pix:" + order.id);
  if (matches.length > 1) throw new Error("Ambiguous Pix payment");
  if (!matches[0]) return null;
  return mp.request("/v1/payments/" + paymentId.parse(matches[0]["id"]));
}
export async function reconcilePix(
  admin: SupabaseClient,
  mp: MercadoPago,
  payment: Record<string, unknown>,
  mode: string,
) {
  const reference = z
    .string()
    .regex(/^pix:[0-9a-f-]{36}$/i)
    .parse(payment["external_reference"]);
  const id = z.uuid().parse(reference.slice(4));
  const row = await admin.from("pix_orders").select("*").eq("id", id).single();
  if (row.error) throw new Error("Pix order unavailable");
  const order = pixOrderSchema.parse(row.data);
  if (order.billing_mode !== mode) throw new Error("Pix environment mismatch");
  const canonical = validatePixPayment(payment, order, mp.seller);
  const applied = await admin.rpc("apply_pix_payment", {
    p_order: order.id,
    p_payment: canonical.id,
    p_status: canonical.status,
    p_version: canonical.modified,
    p_approved_at: canonical.approved,
    p_customer: canonical.customer,
    p_mode: mode,
  });
  if (applied.error) throw new Error("Pix persistence unavailable");
  const saved = await admin.from("pix_orders").select("*").eq("id", order.id).single();
  if (saved.error) throw new Error("Pix order unavailable");
  const current = pixOrderSchema.parse(saved.data);
  return {
    order_id: current.id,
    state: current.state,
    price_cents: current.price_cents,
    expires_at: current.expires_at,
    period_end: current.period_end,
    ...(["creating", "pending", "in_process", "authorized"].includes(current.state)
      ? pixDisplay(payment)
      : { qr_code: null, qr_image: null }),
  };
}
export async function createPix(
  mp: MercadoPago,
  order: PixOrder,
  email: string,
  cpf: string,
  notificationUrl: string,
) {
  if (!validCpf(cpf)) throw new Error("Invalid CPF");
  return mp.request(
    "/v1/payments",
    "POST",
    {
      transaction_amount: order.price_cents / 100,
      description: order.name + " — 12 meses sem renovação automática",
      payment_method_id: "pix",
      external_reference: "pix:" + order.id,
      payer: { email, identification: { type: "CPF", number: cpf.replace(/[.\-\s]/g, "") } },
      date_of_expiration: new Date(order.expires_at).toISOString(),
      notification_url: notificationUrl,
    },
    order.id,
  );
}
