import { z } from "zod";
export const sources = [
  "direct",
  "google",
  "bing",
  "instagram",
  "facebook",
  "whatsapp",
  "youtube",
  "other",
] as const;
export function analyticsPath(path: string): string | null {
  if (path === "/") return "/";
  if (
    [
      "/clube",
      "/academia",
      "/biblioteca",
      "/dicionario",
      "/ferramentas",
      "/busca",
      "/selecao",
      "/profissionais",
    ].includes(path)
  )
    return path;
  if (
    /^\/(?:artigos|receitas|cursos|dicionario|secao|profissionais)\/[a-z0-9_-]{1,140}\/?$/i.test(
      path,
    )
  )
    return path.replace(/\/$/, "");
  return null;
}
export const eventSchema = z
  .object({
    id: z.uuid(),
    visitor: z.uuid(),
    session: z.uuid(),
    path: z.string().max(180),
    source: z.enum(sources),
    consent: z.literal(true),
  })
  .strict();
export function isBot(agent: string) {
  return (
    !agent ||
    /bot|crawler|spider|headless|lighthouse|pagespeed|preview|facebookexternalhit/i.test(agent)
  );
}
export async function anonymousHash(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return [
    ...new Uint8Array(
      await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("base-analytics-v1:" + value)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
