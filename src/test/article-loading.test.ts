// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveArticle } from "@/lib/editorial";
const metadata = {
  slug: "artigo-real",
  title: "Um artigo real",
  dek: "Apresentação",
  section: "historia",
  kicker: "História",
  author_name: "Autora publicada",
  cover_key: "capa",
  reading_minutes: 3,
  seo_title: "",
  seo_description: "",
  tags: [],
  access_level: "premium",
};
afterEach(() => vi.unstubAllGlobals());
describe("Dados de artigos no SSR", () => {
  it("serializa apenas a prévia premium e não consulta o texto com cliente público", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ...metadata,
          body: [{ type: "p", text: "NÃO SERIALIZAR" }],
          editorial_note: "NOTA PRIVADA",
        }),
        { headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetcher);
    const result = await resolveArticle("artigo-real");
    expect(result?.restricted).toBe(true);
    expect(result?.article.body).toEqual([]);
    expect(JSON.stringify(result)).not.toContain("NÃO SERIALIZAR");
    expect(JSON.stringify(result)).not.toContain("NOTA PRIVADA");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("slug inexistente não vira uma falsa página de assinatura", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("null", { headers: { "Content-Type": "application/json" } }),
        ),
    );
    expect(await resolveArticle("nao-existe")).toBeUndefined();
  });
  it("mantém apresentação identificada se o serviço estiver indisponível", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const demo = await resolveArticle("a-panela-de-barro-e-o-tempo");
    expect(demo?.article.publishedLabel).toBe("Edição de apresentação");
    await expect(resolveArticle("artigo-real")).rejects.toThrow("temporariamente indisponível");
  });
});
