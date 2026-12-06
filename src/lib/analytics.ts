export const analyticsChoiceKey = "base-analytics-choice-v1";
export const analyticsExcludedKey = "base-analytics-excluded-v1";
const visitorKey = "base-analytics-visitor-v1";
const sessionKey = "base-analytics-session-v1";
export type AnalyticsChoice = "accepted" | "declined" | null;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export function readAnalyticsChoice(): AnalyticsChoice {
  try {
    const value = JSON.parse(localStorage.getItem(analyticsChoiceKey) ?? "null");
    return value?.expires > Date.now() && ["accepted", "declined"].includes(value.choice)
      ? value.choice
      : null;
  } catch {
    return null;
  }
}
export function setAnalyticsChoice(choice: Exclude<AnalyticsChoice, null>) {
  localStorage.setItem(
    analyticsChoiceKey,
    JSON.stringify({ choice, expires: Date.now() + 180 * 86400000 }),
  );
  if (choice === "declined") {
    localStorage.removeItem(visitorKey);
    localStorage.removeItem(sessionKey);
  }
}
export function privacySignal() {
  return (
    navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  );
}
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
  return /^\/(?:artigos|receitas|cursos|dicionario|secao|profissionais)\/[a-z0-9_-]{1,140}\/?$/i.test(
    path,
  )
    ? path.replace(/\/$/, "")
    : null;
}
export type VisitSource =
  "direct" | "google" | "bing" | "instagram" | "facebook" | "whatsapp" | "youtube" | "other";
export function visitSource(referrer: string, search: string): VisitSource {
  const utm = (new URLSearchParams(search).get("utm_source") ?? "").toLowerCase();
  const known: Record<string, VisitSource> = {
    google: "google",
    bing: "bing",
    instagram: "instagram",
    ig: "instagram",
    facebook: "facebook",
    fb: "facebook",
    whatsapp: "whatsapp",
    wa: "whatsapp",
    youtube: "youtube",
  };
  if (known[utm]) return known[utm];
  if (utm) return "other";
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (["basegastronomia.com.br", "www.basegastronomia.com.br"].includes(host)) return "direct";
    if (/(^|\.)google\.[a-z.]+$/.test(host)) return "google";
    for (const [domain, name] of [
      ["bing.com", "bing"],
      ["instagram.com", "instagram"],
      ["facebook.com", "facebook"],
      ["whatsapp.com", "whatsapp"],
      ["wa.me", "whatsapp"],
      ["youtube.com", "youtube"],
      ["youtu.be", "youtube"],
    ] as const)
      if (host === domain || host.endsWith("." + domain)) return name;
    return "other";
  } catch {
    return "direct";
  }
}
/** No IDs are created without consent. Storage errors disable collection. */
export function analyticsIdentity(source: VisitSource) {
  if (
    readAnalyticsChoice() !== "accepted" ||
    privacySignal() ||
    localStorage.getItem(analyticsExcludedKey) === "1"
  )
    return null;
  const now = Date.now();
  let visitor = JSON.parse(localStorage.getItem(visitorKey) ?? "null");
  if (!visitor || !uuid.test(visitor.id) || !(visitor.expires > now)) {
    visitor = { id: crypto.randomUUID(), expires: now + 90 * 86400000 };
    localStorage.setItem(visitorKey, JSON.stringify(visitor));
  }
  let session = JSON.parse(localStorage.getItem(sessionKey) ?? "null");
  if (
    !session ||
    !uuid.test(session.id) ||
    session.last < now - 30 * 60000 ||
    session.last > now ||
    session.visitor !== visitor.id
  )
    session = { id: crypto.randomUUID(), visitor: visitor.id, source, last: now };
  session.last = now;
  localStorage.setItem(sessionKey, JSON.stringify(session));
  return {
    visitor: visitor.id as string,
    session: session.id as string,
    source: session.source as VisitSource,
  };
}
