// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  recipePayloadSchema,
  termPayloadSchema,
  culinaryCatalog,
  culinarySearch,
  toRecipe,
} from "@/lib/culinary";
import type { CulinaryEntry } from "@/lib/culinary";
import { makeShoppingList, parseSelections } from "@/lib/kitchen";
import { scaleQuantity } from "@/lib/scale";
export const recipePayload = {
  dek: "Receita publicada",
  author: "Autora real",
  origin: "Minas Gerais",
  baseServings: 4,
  prepMinutes: 10,
  cookMinutes: 20,
  restMinutes: 5,
  difficulty: "Fácil",
  ingredients: [
    {
      id: "flour",
      name: "Farinha",
      quantity: 200,
      unit: "g",
      group: "Massa",
      note: "",
      scalable: true,
    },
    {
      id: "fixed",
      name: "Fermento fixo",
      quantity: 5,
      unit: "g",
      group: "Massa",
      note: "Não aumentar linearmente",
      scalable: false,
    },
    {
      id: "taste",
      name: "Sal",
      quantity: null,
      unit: "pitada",
      group: "Massa",
      note: "Ajustar no preparo",
      scalable: false,
    },
  ],
  steps: [{ id: "step-1", text: "Misture os ingredientes." }],
  notes: [],
  allergens: ["Trigo"],
  equipment: ["Tigela"],
  references: ["Referência do autor"],
  tags: ["massa"],
};
const termPayload = {
  category: "Técnica",
  short: "Uma técnica publicada",
  definition: ["Explicação real"],
  etymology: "Origem conhecida",
  related: [],
  references: [],
};
export const row: CulinaryEntry = {
  id: "00000000-0000-4000-a000-000000000100",
  kind: "recipe",
  slug: "massa-real",
  title: "Massa da autora",
  owner_id: "00000000-0000-4000-a000-000000000001",
  status: "published",
  published_at: "2026-01-01T00:00:00Z",
  cover_key: "paoDeQueijo",
  seo_title: "Massa: como preparar",
  seo_description: "Receita explicada",
  payload: recipePayload,
  revision: 1,
};
afterEach(() => vi.unstubAllGlobals());
describe("Contratos e ferramentas do CMS culinário", () => {
  it("valida receitas e recusa unidades, quantidades e IDs incompatíveis", () => {
    expect(recipePayloadSchema.safeParse(recipePayload).success).toBe(true);
    for (const changes of [
      { baseServings: 0 },
      { ingredients: [{ ...recipePayload.ingredients[0], quantity: -1 }] },
      { ingredients: [{ ...recipePayload.ingredients[0], unit: "xícara inventada" }] },
      { steps: [] },
      { ingredients: [recipePayload.ingredients[0], recipePayload.ingredients[0]] },
    ]) {
      expect(recipePayloadSchema.safeParse({ ...recipePayload, ...changes }).success).toBe(false);
    }
  });
  it("recusa verbete sem definição ou categoria válida", () => {
    expect(termPayloadSchema.safeParse(termPayload).success).toBe(true);
    expect(termPayloadSchema.safeParse({ ...termPayload, category: null }).success).toBe(false);
    expect(termPayloadSchema.safeParse({ ...termPayload, definition: [] }).success).toBe(false);
  });
  it("receita publicada funciona em porções e compras sem depender do catálogo local", () => {
    const recipe = toRecipe(row);
    expect(recipe.demonstration).toBe(false);
    expect(recipe.author).toBe("Autora real");
    expect(scaleQuantity({ ...recipe.ingredients[0]!, quantity: 0, unit: "un" }, 4, 8)).toBe(0);
    expect(scaleQuantity(recipe.ingredients[0]!, 4, 8)).toBe(400);
    expect(scaleQuantity(recipe.ingredients[1]!, 4, 8)).toBe(5);
    expect(scaleQuantity(recipe.ingredients[2]!, 4, 8)).toBeNull();
    const list = makeShoppingList(parseSelections("massa-real:8", [recipe]), [recipe]);
    expect(list.find((i) => i.name === "Farinha")?.quantity).toBe(400);
    expect(list.find((i) => i.name === "Fermento fixo")?.quantity).toBe(5);
    expect(list.find((i) => i.name === "Sal")?.quantity).toBeNull();
    expect(culinarySearch("farinha", { recipes: [recipe], terms: [] })).toMatchObject([
      { kind: "receita", slug: "massa-real" },
    ]);
  });
  it("catálogo indisponível usa apresentação explicitamente identificada", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "Consulta indisponível" }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const catalog = await culinaryCatalog();
    expect(catalog.unavailable).toBe(true);
    expect(catalog.recipes.every((r) => r.demonstration)).toBe(true);
  });
  it("publicação real substitui exemplos do mesmo domínio e preserva SEO/autoria", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify([row]), { headers: { "Content-Type": "application/json" } }),
      );
    vi.stubGlobal("fetch", fetcher);
    const catalog = await culinaryCatalog();
    expect(catalog.recipes.map((r) => r.slug)).toEqual(["massa-real"]);
    expect(catalog.recipes[0]?.seoTitle).toBe("Massa: como preparar");
    expect(String(fetcher.mock.calls[0]?.[0])).toContain("status=eq.published");
    expect(String(fetcher.mock.calls[0]?.[0])).toContain("published_at=lte.");
  });
});
