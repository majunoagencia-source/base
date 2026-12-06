import { sections } from "@/content/sections";
export const siteOrigin = "https://basegastronomia.com.br";
const publicPages = new Set([
  "/",
  "/academia",
  "/biblioteca",
  "/clube",
  "/dicionario",
  "/ferramentas",
  "/selecao",
  "/profissionais",
]);
const publicSections = new Set(
  sections
    .filter(
      (s) =>
        s.status === "disponivel" &&
        !["dicionario", "academia", "biblioteca", "clube"].includes(s.slug),
    )
    .map((s) => "/secao/" + s.slug),
);
export function indexablePath(pathname: string): boolean {
  return (
    publicPages.has(pathname) ||
    publicSections.has(pathname) ||
    /^\/(artigos|receitas|dicionario|cursos|profissionais)\/[a-z0-9]+(-[a-z0-9]+)*$/u.test(pathname)
  );
}
export function canonicalUrl(pathname: string): string {
  // Never let a request Host, query string, or protocol-relative path choose the origin.
  const path = pathname.split(/[?#]/u)[0] ?? "/";
  if (!path.startsWith("/") || path.startsWith("//") || /[\\\s]/u.test(path))
    throw new Error("Caminho canônico inválido");
  return siteOrigin + (path === "/" ? path : path.replace(/\/+$/u, ""));
}
export function seoHead(pathname: string, unavailable = false) {
  const path = pathname.replace(/\/+$/u, "") || "/";
  if (unavailable || !indexablePath(path))
    return { meta: [{ name: "robots", content: "noindex, follow" }], links: [] };
  const url = canonicalUrl(path);
  return {
    meta: [
      { property: "og:url", content: url },
      { property: "og:locale", content: "pt_BR" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
export const sitemapStaticPaths = [...publicPages, ...publicSections];
export function sitemapXml(paths: Array<{ path: string; modified?: string }>): string {
  const escape = (value: string) =>
    value.replace(
      /[<>&"']/gu,
      (char) =>
        ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char] ?? char,
    );
  const unique = new Map<string, string>();
  for (const entry of paths) {
    if (!indexablePath(entry.path)) continue;
    const url = canonicalUrl(entry.path);
    const date = entry.modified ? new Date(entry.modified) : null;
    const lastmod =
      date && Number.isFinite(date.getTime())
        ? "<lastmod>" + date.toISOString() + "</lastmod>"
        : "";
    unique.set(url, "<url><loc>" + escape(url) + "</loc>" + lastmod + "</url>");
  }
  if (unique.size > 50000) throw new Error("Sitemap exige particionamento");
  return (
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [...unique.values()].join("") +
    "</urlset>"
  );
}

/** Redirect only the known alias, never an arbitrary Host supplied by the request. */
export function canonicalRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  const alias = "www.basegastronomia.com.br";
  const host = request.headers.get("host")?.toLowerCase();
  const forwardedHost = request.headers.get("x-forwarded-host")?.toLowerCase();
  if (
    (url.hostname !== alias && host !== alias && forwardedHost !== alias) ||
    !["GET", "HEAD"].includes(request.method)
  )
    return null;
  return new Response(null, {
    status: 308,
    headers: { location: siteOrigin + url.pathname + url.search },
  });
}
