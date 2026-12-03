import { describe, expect, it } from "vitest";
import { normalize, search } from "@/lib/search";

describe("busca local", () => {
  it("ignora acentos e caixa", () => {
    expect(normalize("Dendê")).toBe("dende");
    expect(search("DENDE").some((r) => r.kind === "termo" && r.slug === "dende")).toBe(true);
  });
  it("encontra receita por ingrediente", () => {
    expect(search("polvilho").some((r) => r.kind === "receita")).toBe(true);
  });
  it("exige todas as palavras", () => {
    expect(search("moqueca inexistentexyz")).toEqual([]);
  });
  it("prioriza correspondência no título", () => {
    expect(search("moqueca")[0]?.slug).toBe("a-panela-de-barro-e-o-tempo");
  });
  it("busca vazia não retorna nada", () => {
    expect(search("   ")).toEqual([]);
  });
});
