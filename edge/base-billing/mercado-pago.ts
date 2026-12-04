/** Server-only adapter. Never import this module from a public route/component. */
export type BillingMode = "test" | "production";
export type Terms = { id: string; price_cents: number; interval: "month" | "year" };
export function subscriptionVersion(sub: Record<string, unknown>): number {
  // Canonical modification time is present on real API responses where the
  // undocumented numeric version may be absent. Never substitute arrival time.
  if (typeof sub["last_modified"] === "string") {
    const timestamp = Date.parse(sub["last_modified"]);
    if (Number.isSafeInteger(timestamp) && timestamp >= 0) return timestamp;
    throw new Error("Invalid canonical modification time");
  }
  const version = sub["version"];
  if (
    (typeof version === "number" || (typeof version === "string" && /^\d+$/.test(version))) &&
    Number.isSafeInteger(Number(version)) &&
    Number(version) >= 0
  )
    return Number(version);
  throw new Error("Missing canonical subscription revision");
}
export class ProviderError extends Error {
  constructor(
    readonly status: number,
    readonly operation: string,
    readonly reason: string,
  ) {
    super("Provider unavailable");
  }
}
export function cents(amount: unknown): number {
  if (
    (typeof amount !== "number" && typeof amount !== "string") ||
    !/^\d+(\.\d{1,2})?$/.test(String(amount))
  ) {
    throw new Error("Invalid amount");
  }
  const value = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error("Invalid amount");
  }
  return value;
}
export function checkoutUrl(value: string, id: string): string {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.hostname !== "www.mercadopago.com.br" ||
    url.port ||
    url.username ||
    url.password ||
    url.pathname !== "/subscriptions/checkout" ||
    url.searchParams.getAll("preapproval_id").length !== 1 ||
    url.searchParams.get("preapproval_id") !== id
  ) {
    throw new Error("Invalid checkout URL");
  }
  return url.href;
}
export function periodEnd(start: string, interval: "month" | "year"): string {
  const date = new Date(start);
  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid payment date");
  }
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + (interval === "year" ? 12 : 1));
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return date.toISOString();
}
export class MercadoPago {
  constructor(
    private token: string,
    readonly seller: string,
    private transport: typeof fetch = fetch,
    readonly mode: BillingMode = "test",
  ) {}
  async request(
    path: string,
    method = "GET",
    body?: unknown,
    idempotencyKey?: string,
  ): Promise<Record<string, unknown>> {
    if (
      !/^\/(users\/me|preapproval(?:\/[a-z0-9-]+)?|authorized_payments(?:\/[a-z0-9-]+)?|v1\/payment_methods|v1\/payments(?:\/[a-z0-9-]+)?)(?:\?.*)?$/i.test(
        path,
      )
    ) {
      throw new Error("Invalid provider path");
    }
    const response = await this.transport("https://api.mercadopago.com" + path, {
      method,
      headers: {
        Authorization: "Bearer " + this.token,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok) {
      let reason = "unspecified";
      try {
        const details = await response.json();
        const message = typeof details.message === "string" ? details.message.toLowerCase() : "";
        if (/payer.*collector|collector.*payer|same.*user|same.*email/.test(message))
          reason = "payer_is_seller";
        else if (/transaction_amount|minimum.*amount|amount.*minimum/.test(message))
          reason = "amount_rejected";
        else if (/frequency/.test(message)) reason = "frequency_rejected";
        else if (/limit/.test(message)) reason = "pagination_rejected";
        else if (/permission|unauthoriz|forbidden/.test(message)) reason = "permission_denied";
      } catch {
        /* Never expose raw provider bodies, emails, tokens or request details. */
      }
      throw new ProviderError(
        response.status,
        path.startsWith("/preapproval/search")
          ? "subscription_search"
          : method === "POST" && path === "/preapproval"
            ? "subscription_create"
            : "provider_read",
        reason,
      );
    }
    return response.json();
  }
  async verifySeller(): Promise<Record<string, unknown>> {
    const user = await this.request("/users/me");
    if (
      String(user["id"]) !== this.seller ||
      user["site_id"] !== "MLB" ||
      !Array.isArray(user["tags"]) ||
      user["tags"].includes("test_user") !== (this.mode === "test")
    ) {
      throw new Error(this.mode === "test" ? "Test seller required" : "Production seller required");
    }
    return user;
  }
  async verifyTestSeller(): Promise<void> {
    if (this.mode !== "test") throw new Error("Test seller required");
    await this.verifySeller();
  }
  async findByReference(reference: string): Promise<Record<string, unknown> | null> {
    const found: Array<Record<string, unknown>> = [];
    // Scan the authenticated seller's complete bounded catalogue. Do not assume
    // an unsupported search filter proves absence or expose other buyers' data.
    for (let offset = 0; offset < 1000; offset += 100) {
      const page = await this.request("/preapproval/search?limit=100&offset=" + offset);
      const paging = page["paging"] as Record<string, unknown> | undefined;
      const total = paging?.["total"];
      const results = page["results"];
      if (
        !Number.isSafeInteger(total) ||
        Number(total) < 0 ||
        Number(total) > 1000 ||
        !Array.isArray(results)
      )
        throw new Error("Provider search incomplete");
      for (const row of results) {
        if (!row || typeof row !== "object") throw new Error("Invalid search result");
        if (row.external_reference === reference) found.push(row);
      }
      if (offset + results.length >= Number(total)) {
        if (found.length > 1) throw new Error("Ambiguous provider subscription");
        return found[0] ?? null;
      }
      if (results.length !== 100) throw new Error("Provider search incomplete");
    }
    throw new Error("Provider search incomplete");
  }
  async create(terms: Terms, reason: string, email: string, site: string) {
    return this.request("/preapproval", "POST", {
      reason,
      external_reference: terms.id,
      payer_email: email,
      auto_recurring: {
        frequency: terms.interval === "year" ? 12 : 1,
        frequency_type: "months",
        transaction_amount: terms.price_cents / 100,
        currency_id: "BRL",
      },
      back_url: site + "/clube?retorno=pagamento",
      status: "pending",
    });
  }
  validateSubscription(sub: Record<string, unknown>, terms: Terms): void {
    const recurring = sub["auto_recurring"] as Record<string, unknown> | undefined;
    if (
      String(sub["collector_id"]) !== this.seller ||
      sub["external_reference"] !== terms.id ||
      !recurring ||
      recurring["currency_id"] !== "BRL" ||
      cents(recurring["transaction_amount"]) !== terms.price_cents ||
      recurring["frequency_type"] !== "months" ||
      recurring["frequency"] !== (terms.interval === "year" ? 12 : 1) ||
      recurring["free_trial"]
    ) {
      throw new Error("Subscription terms mismatch");
    }
  }
  validatePayment(
    payment: Record<string, unknown>,
    invoice: Record<string, unknown>,
    terms: Terms,
    subscription: string,
    now = Date.now(),
  ) {
    const invoicePayment = invoice["payment"] as Record<string, unknown> | undefined;
    if (
      invoice["preapproval_id"] !== subscription ||
      String(invoicePayment?.["id"]) !== String(payment["id"]) ||
      payment["live_mode"] !== (this.mode === "production") ||
      String(payment["collector_id"]) !== this.seller ||
      payment["currency_id"] !== "BRL" ||
      cents(payment["transaction_amount"]) !== terms.price_cents ||
      invoice["currency_id"] !== "BRL" ||
      cents(invoice["transaction_amount"]) !== terms.price_cents
    ) {
      throw new Error("Payment mismatch");
    }
    const modified = Date.parse(String(payment["date_last_updated"]));
    const debit = Date.parse(String(invoice["debit_date"]));
    if (
      !Number.isFinite(modified) ||
      modified > now + 300_000 ||
      !Number.isFinite(debit) ||
      debit > now + 300_000
    ) {
      throw new Error("Invalid payment date");
    }
    return {
      id: String(payment["id"]),
      status: String(payment["status"]),
      modified,
      period_end: periodEnd(new Date(debit).toISOString(), terms.interval),
    };
  }
}
