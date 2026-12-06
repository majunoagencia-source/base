import { afterEach, expect, it, vi } from "vitest";
import { handleAnalytics } from "../../edge/base-analytics/handler";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), roles: vi.fn(), getUser: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: mocks.rpc,
    auth: { getUser: mocks.getUser },
    from: () => ({ select: () => ({ eq: mocks.roles }) }),
  }),
}));
const key = "sb_publishable_Wqj2MVBODCHByod9F7cvUA_3ACiLFKL";
const env = {
  get: (name: string) =>
    ({ SUPABASE_URL: "https://example.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "server-secret" })[
      name
    ],
};
const event = {
  id: "a2000000-0000-4000-8000-000000000021",
  visitor: "a2000000-0000-4000-8000-000000000022",
  session: "a2000000-0000-4000-8000-000000000023",
  path: "/cursos/cozinha",
  source: "whatsapp",
  consent: true,
};
function req(body: unknown = event, extra: Record<string, string> = {}) {
  return new Request("https://example.supabase.co/functions/v1/base-analytics", {
    method: "POST",
    headers: {
      origin: "https://basegastronomia.com.br",
      apikey: key,
      "user-agent": "Mozilla/5.0",
      "cf-connecting-ip": "192.0.2.1",
      "content-type": "application/json",
      ...extra,
    },
    body: JSON.stringify(body),
  });
}
afterEach(() => vi.resetAllMocks());
it("only accepts the configured origin and public key", async () => {
  expect((await handleAnalytics(req(event, { origin: "https://evil.example" }), env)).status).toBe(
    403,
  );
  expect((await handleAnalytics(req(event, { apikey: "wrong" }), env)).status).toBe(401);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("ignores bots and privacy signals without recording", async () => {
  for (const headers of [{ "user-agent": "Googlebot" }, { dnt: "1" }, { "sec-gpc": "1" }])
    expect(await (await handleAnalytics(req(event, headers), env)).json()).toEqual({
      recorded: false,
    });
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("rejects absent consent and ignores private paths", async () => {
  expect((await handleAnalytics(req({ ...event, consent: false }), env)).status).toBe(400);
  expect(await (await handleAnalytics(req({ ...event, path: "/conta" }), env)).json()).toEqual({
    recorded: false,
  });
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("persists only hashes and categories, with server timestamps", async () => {
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  expect((await handleAnalytics(req(), env)).status).toBe(200);
  const payload = mocks.rpc.mock.calls[0]![1];
  expect(payload.p_visitor).toMatch(/^[a-f0-9]{64}$/);
  expect(payload.p_visitor).not.toBe(event.visitor);
  expect(payload.p_minute_key).not.toContain("192.0.2.1");
  expect(Object.keys(payload).sort()).toEqual([
    "p_day_key",
    "p_id",
    "p_minute_key",
    "p_path",
    "p_session",
    "p_source",
    "p_visitor",
  ]);
});
it("verifies authentication and excludes staff server-side", async () => {
  mocks.getUser.mockResolvedValue({ data: { user: { id: "staff" } }, error: null });
  mocks.roles.mockResolvedValue({ data: [{ role: "admin" }], error: null });
  expect(
    await (await handleAnalytics(req(event, { authorization: "Bearer valid-token" }), env)).json(),
  ).toEqual({ recorded: false });
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("honors rate limiting and fails closed without the gateway address", async () => {
  mocks.rpc.mockResolvedValue({ data: false, error: null });
  expect((await handleAnalytics(req(), env)).status).toBe(429);
  expect((await handleAnalytics(req(event, { "cf-connecting-ip": "" }), env)).status).toBe(503);
});
