import { describe, expect, it, vi, beforeEach } from "vitest";
import { canonicalUrl, canonicalRedirect, seoHead, sitemapXml } from "@/lib/seo";
const db = vi.hoisted(() => ({ rows: {} as Record<string, unknown[]>, fail: false }));
vi.mock("@/lib/editorial", () => ({
  publicEditorialClient: () => ({
    from: (table: string) => {
      let start = 0,
        end = 199;
      const query = {
        select: () => query,
        order: () => query,
        eq: () => query,
        lte: () => query,
        range: (a: number, b: number) => {
          start = a;
          end = b;
          return query;
        },
        then: (resolve: (value: unknown) => unknown) =>
          Promise.resolve(
            resolve({
              data: (db.rows[table] ?? []).slice(start, end + 1),
              error: db.fail ? new Error("unavailable") : null,
            }),
          ),
      };
      return query;
    },
  }),
}));
import { sitemapResponse } from "@/lib/sitemap.server";
beforeEach(() => {
  db.rows = {};
  db.fail = false;
});
describe("SEO boundaries", () => {
  it("redirects the known www alias without changing paths or accepting arbitrary hosts", () => {
    const response = canonicalRedirect(
      new Request("https://www.basegastronomia.com.br/conta?teste=1"),
    );
    expect(response?.status).toBe(308);
    expect(response?.headers.get("location")).toBe("https://basegastronomia.com.br/conta?teste=1");
    expect(
      canonicalRedirect(
        new Request("http://localhost/conta", { headers: { host: "www.basegastronomia.com.br" } }),
      )?.status,
    ).toBe(308);
    expect(
      canonicalRedirect(
        new Request("http://localhost/conta", {
          headers: { "x-forwarded-host": "www.basegastronomia.com.br" },
        }),
      )?.status,
    ).toBe(308);
    expect(canonicalRedirect(new Request("https://basegastronomia.com.br/"))).toBeNull();
    expect(canonicalRedirect(new Request("https://evil.example/"))).toBeNull();
    expect(
      canonicalRedirect(new Request("https://www.basegastronomia.com.br/api", { method: "POST" })),
    ).toBeNull();
  });
  it("pins canonical origin and removes query, fragments and trailing slashes", () => {
    expect(canonicalUrl("/receitas/pao/?utm_source=x#passos")).toBe(
      "https://basegastronomia.com.br/receitas/pao",
    );
    for (const path of ["//evil.example", "https://evil.example", "/bad\\path"])
      expect(() => canonicalUrl(path)).toThrow();
  });
  it("keeps private, search, future and unknown routes out of indexing", () => {
    for (const path of [
      "/conta",
      "/admin",
      "/gestao",
      "/editor-culinario",
      "/compras",
      "/membros",
      "/busca",
      "/aulas/123",
      "/certificados/123",
      "/verificar/123",
      "/secao/selecao",
      "/inexistente",
    ]) {
      expect(seoHead(path).meta).toContainEqual({ name: "robots", content: "noindex, follow" });
      expect(seoHead(path).links).toEqual([]);
    }
    expect(seoHead("/receitas/pao").links).toEqual([
      { rel: "canonical", href: "https://basegastronomia.com.br/receitas/pao" },
    ]);
    expect(seoHead("/receitas/pao", true).links).toEqual([]);
  });
  it("deduplicates sitemap entries and omits private URLs and invented dates", () => {
    const xml = sitemapXml([
      { path: "/" },
      { path: "/" },
      { path: "/conta" },
      { path: "/artigos/pao", modified: "2026-12-01T12:00:00Z" },
      { path: "/cursos/cocao", modified: "invalid" },
    ]);
    expect(xml.match(/<url>/gu)).toHaveLength(3);
    expect(xml).not.toContain("/conta");
    expect(xml).toContain("<lastmod>2026-12-01T12:00:00.000Z</lastmod>");
    expect(xml).not.toContain("invalid");
  });
  it("paginates published catalogs instead of stopping at the API row limit", async () => {
    db.rows["articles"] = Array.from({ length: 201 }, (_, i) => ({
      slug: "materia-" + i,
      updated_at: "2026-12-01T12:00:00Z",
    }));
    db.rows["culinary_entries"] = [
      { slug: "pao", kind: "recipe" },
      { slug: "emulsao", kind: "term" },
    ];
    db.rows["courses"] = [{ slug: "cozinha" }];
    const response = await sitemapResponse();
    const xml = await response.text();
    expect(response.status).toBe(200);
    expect(xml).toContain("/artigos/materia-200");
    expect(xml).toContain("/receitas/pao");
    expect(xml).toContain("/dicionario/emulsao");
    expect(xml).toContain("/cursos/cozinha");
    expect(xml).not.toContain("escargots-a-bourguignonne");
  });
  it("returns retryable failure instead of a misleading success if a catalog fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    db.fail = true;
    try {
      const response = await sitemapResponse();
      expect(response.status).toBe(503);
      expect(response.headers.get("cache-control")).toBe("no-store");
    } finally {
      log.mockRestore();
    }
  });
});
