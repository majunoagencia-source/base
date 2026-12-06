import { createClient } from "@supabase/supabase-js";
import { analyticsPath, eventSchema, isBot, anonymousHash } from "./validation.ts";
import { limitedBody } from "./body.ts";
const site = "https://basegastronomia.com.br";
const publicKey = "sb_publishable_Wqj2MVBODCHByod9F7cvUA_3ACiLFKL";
export async function handleAnalytics(
  request: Request,
  env: { get(name: string): string | undefined },
) {
  const cors = {
    "Access-Control-Allow-Origin": site,
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
    "Cache-Control": "no-store",
  };
  const reply = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  if (request.headers.get("origin") !== site) return reply({ error: "Origin not allowed" }, 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  // Anonymous ingestion authenticates the public client key; reporting is separately protected by Auth/RLS.
  if (request.headers.get("apikey") !== publicKey)
    return reply({ error: "Client key required" }, 401);
  if (
    request.headers.get("dnt") === "1" ||
    request.headers.get("sec-gpc") === "1" ||
    isBot(request.headers.get("user-agent") ?? "")
  )
    return reply({ recorded: false });
  try {
    const parsed = eventSchema.safeParse(JSON.parse(await limitedBody(request, 2048)));
    if (!parsed.success) return reply({ error: "Invalid event" }, 400);
    const path = analyticsPath(parsed.data.path);
    if (!path) return reply({ recorded: false });
    const secret = env.get("SUPABASE_SERVICE_ROLE_KEY"),
      url = env.get("SUPABASE_URL");
    if (!secret || !url) return reply({ error: "Unavailable" }, 503);
    const admin = createClient(url, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
    if (token && token !== publicKey && token !== env.get("SUPABASE_ANON_KEY")) {
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data.user) return reply({ error: "Invalid session" }, 401);
      const roles = await admin.from("user_roles").select("role").eq("user_id", data.user.id);
      if (roles.error) return reply({ error: "Unavailable" }, 503);
      if (roles.data.length) return reply({ recorded: false });
    }
    const ip = request.headers.get("cf-connecting-ip");
    if (!ip || ip.length > 64 || !/^[\da-f:.]+$/i.test(ip))
      return reply({ error: "Gateway unavailable" }, 503);
    const now = Date.now(),
      day = Math.floor(now / 86400000),
      minute = Math.floor(now / 60000);
    const [visitor, session, minuteKey, dayKey] = await Promise.all([
      anonymousHash(secret, "visitor:" + parsed.data.visitor),
      anonymousHash(secret, "session:" + parsed.data.visitor + ":" + parsed.data.session),
      anonymousHash(secret, "limit:" + minute + ":" + ip),
      anonymousHash(secret, "daily:" + day + ":" + ip),
    ]);
    const result = await admin.rpc("analytics_record", {
      p_id: parsed.data.id,
      p_visitor: visitor,
      p_session: session,
      p_path: path,
      p_source: parsed.data.source,
      p_minute_key: minuteKey,
      p_day_key: dayKey,
    });
    if (result.error) return reply({ error: "Unavailable" }, 503);
    return reply({ recorded: result.data === true }, result.data ? 200 : 429);
  } catch {
    return reply({ error: "Invalid request" }, 400);
  }
}
