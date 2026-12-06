import { afterEach, describe, expect, it, vi } from "vitest";
import {
  analyticsIdentity,
  analyticsPath,
  analyticsChoiceKey,
  analyticsExcludedKey,
  readAnalyticsChoice,
  setAnalyticsChoice,
  visitSource,
} from "@/lib/analytics";
import {
  analyticsPath as edgePath,
  anonymousHash,
  eventSchema,
  isBot,
} from "../../edge/base-analytics/validation";
afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});
describe("analytics boundaries", () => {
  it("creates no identity before consent and clears it on refusal", () => {
    expect(analyticsIdentity("direct")).toBeNull();
    expect(localStorage.length).toBe(0);
    setAnalyticsChoice("accepted");
    const first = analyticsIdentity("whatsapp")!;
    expect(first.visitor).toMatch(/^[a-f0-9-]{36}$/);
    expect(analyticsIdentity("google")).toEqual(first);
    setAnalyticsChoice("declined");
    expect(analyticsIdentity("direct")).toBeNull();
    expect(localStorage.length).toBe(1);
  });
  it("starts a new session after 30 minutes while keeping the visitor", () => {
    vi.useFakeTimers();
    setAnalyticsChoice("accepted");
    const first = analyticsIdentity("direct")!;
    vi.advanceTimersByTime(31 * 60000);
    const next = analyticsIdentity("google")!;
    expect(next.session).not.toBe(first.session);
    expect(next.visitor).toBe(first.visitor);
    expect(next.source).toBe("google");
  });
  it("respects exclusion and expired permission", () => {
    setAnalyticsChoice("accepted");
    localStorage.setItem(analyticsExcludedKey, "1");
    expect(analyticsIdentity("direct")).toBeNull();
    localStorage.removeItem(analyticsExcludedKey);
    localStorage.setItem(analyticsChoiceKey, JSON.stringify({ choice: "accepted", expires: 0 }));
    expect(readAnalyticsChoice()).toBeNull();
    expect(analyticsIdentity("direct")).toBeNull();
  });
  it.each([
    "/conta",
    "/gestao",
    "/admin",
    "/aulas/secret",
    "/busca?email=private@example.com",
    "/artigos/teste?token=secret",
    "//evil.com",
    "/cursos/private@email.com",
  ])("does not collect private or malformed route %s", (path) => {
    expect(analyticsPath(path)).toBeNull();
    expect(edgePath(path)).toBeNull();
  });
  it.each([
    "/",
    "/cursos/cozinha",
    "/artigos/mise-en-place",
    "/secao/historia",
    "/dicionario/emulsao",
    "/clube",
  ])("normalizes allowed paths consistently %s", (path) =>
    expect(analyticsPath(path)).toBe(edgePath(path)),
  );
  it("stores a source category, never raw referrer or arbitrary campaign values", () => {
    expect(visitSource("", "?utm_source=whatsapp&email=private")).toBe("whatsapp");
    expect(visitSource("https://www.google.com/search?q=private", "")).toBe("google");
    expect(visitSource("https://evilgoogle.com/?secret=abc", "")).toBe("other");
    expect(visitSource("", "?utm_source=private@example.com")).toBe("other");
  });
  it("filters common bots and derives opaque separated keys", async () => {
    expect(isBot("Googlebot")).toBe(true);
    expect(isBot("Mozilla/5.0")).toBe(false);
    const hash = await anonymousHash("secret", "visitor:test");
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toBe(await anonymousHash("secret", "session:test"));
    expect(eventSchema.safeParse({ consent: false }).success).toBe(false);
  });
});
