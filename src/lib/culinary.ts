import { z } from "zod";
import { publicEditorialClient } from "./editorial";
import { recipes as demoRecipes } from "@/content/recipes";
import { terms as demoTerms } from "@/content/dictionary";
import { images } from "@/content/images";
import type { Recipe, DictionaryTerm } from "@/content/types";
import { normalize } from "./search";
import type { SearchResult } from "./search";

export function culinarySearch(
  query: string,
  catalog: { recipes: Array<Recipe>; terms: Array<DictionaryTerm> },
): Array<SearchResult> {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const matches = (value: string) => words.every((word) => normalize(value).includes(word));
  return [
    ...catalog.recipes
      .filter((r) =>
        matches(
          [r.title, r.dek, r.origin, ...r.tags, ...r.ingredients.map((i) => i.name)].join(" "),
        ),
      )
      .map((r) => ({ kind: "receita" as const, slug: r.slug, title: r.title, summary: r.dek })),
    ...catalog.terms
      .filter((t) => matches([t.term, t.short, ...t.definition].join(" ")))
      .map((t) => ({ kind: "termo" as const, slug: t.slug, title: t.term, summary: t.short })),
  ];
}
export const units = [
  "g",
  "kg",
  "ml",
  "l",
  "un",
  "colher de sopa",
  "colher de chá",
  "pitada",
] as const;
const text = z.string().trim().min(1);
const lines = z.array(text.max(2000)).max(40);
export const ingredientSchema = z.object({
  id: text.max(80),
  name: text.max(200),
  quantity: z.number().finite().nonnegative().max(1_000_000).nullable(),
  unit: z.enum(units),
  group: z.string().max(120),
  note: z.string().max(500),
  scalable: z.boolean(),
});
export const recipePayloadSchema = z
  .object({
    dek: text.max(1000),
    author: text.max(120),
    origin: text.max(120),
    baseServings: z.number().int().min(1).max(24),
    prepMinutes: z.number().int().min(0).max(10_080),
    cookMinutes: z.number().int().min(0).max(10_080),
    restMinutes: z.number().int().min(0).max(10_080),
    difficulty: z.enum(["Fácil", "Média", "Avançada"]),
    ingredients: z.array(ingredientSchema).min(1).max(100),
    steps: z
      .array(z.object({ id: text.max(80), text: text.max(5000) }))
      .min(1)
      .max(100),
    notes: lines,
    allergens: lines,
    equipment: lines,
    references: lines,
    tags: z.array(text.max(60)).max(20),
  })
  .refine(
    (p) =>
      new Set(p.ingredients.map((i) => i.id)).size === p.ingredients.length &&
      new Set(p.steps.map((s) => s.id)).size === p.steps.length,
    "Identificadores duplicados em ingredientes ou etapas.",
  );
export const termPayloadSchema = z.object({
  category: z.enum(["Técnica", "Ingrediente", "Utensílio", "Preparo", "Ciência"]),
  short: text.max(1000),
  definition: z.array(text.max(5000)).min(1).max(40),
  etymology: z.string().max(2000),
  related: z.array(text.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(160)).max(30),
  references: lines,
});
export const entrySchema = z.object({
  id: z.uuid(),
  kind: z.enum(["recipe", "term"]),
  slug: text.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(160),
  title: text.min(3).max(240),
  owner_id: z.uuid(),
  status: z.enum(["draft", "review", "published", "changes_requested"]),
  published_at: z.string().nullable(),
  cover_key: z.enum(["capa", "feijao", "ingredientes", "paoDeQueijo", "faca", "mesa"]),
  seo_title: z.string().max(240),
  seo_description: z.string().max(500),
  payload: z.unknown(),
  revision: z.number().int(),
});
export type CulinaryEntry = z.infer<typeof entrySchema>;
export function toRecipe(row: CulinaryEntry): Recipe {
  const data = recipePayloadSchema.parse(row.payload);
  return {
    ...data,
    slug: row.slug,
    title: row.title,
    image: images[row.cover_key],
    demonstration: false,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}
export function toTerm(row: CulinaryEntry): DictionaryTerm {
  const data = termPayloadSchema.parse(row.payload);
  return {
    ...data,
    slug: row.slug,
    term: row.title,
    demonstration: false,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}
export async function culinaryCatalog() {
  try {
    const client = publicEditorialClient();
    const rows: Array<CulinaryEntry> = [];
    // Read every page, rather than silently hiding entries after the API's row limit.
    for (let start = 0; ; start += 200) {
      const result = await client
        .from("culinary_entries")
        .select("*")
        .eq("status", "published")
        .lte("published_at", new Date().toISOString())
        .order("id")
        .range(start, start + 199);
      if (result.error) {
        throw result.error;
      }
      const page = z.array(entrySchema).parse(result.data);
      rows.push(...page);
      if (page.length < 200) {
        break;
      }
      if (start >= 9800) {
        throw new Error("Catálogo excedeu a capacidade desta consulta.");
      }
    }
    const recipes = rows.filter((r) => r.kind === "recipe").map(toRecipe);
    const terms = rows
      .filter((r) => r.kind === "term")
      .map(toTerm)
      .sort((a, b) => a.term.localeCompare(b.term, "pt-BR"));
    return {
      recipes:
        recipes.length > 0 ? recipes : demoRecipes.map((r) => ({ ...r, demonstration: true })),
      terms: terms.length > 0 ? terms : demoTerms.map((t) => ({ ...t, demonstration: true })),
      unavailable: false,
    };
  } catch {
    return {
      recipes: demoRecipes.map((r) => ({ ...r, demonstration: true })),
      terms: demoTerms.map((t) => ({ ...t, demonstration: true })),
      unavailable: true,
    };
  }
}
export async function resolveRecipe(slug: string) {
  const catalog = await culinaryCatalog();
  const recipe = catalog.recipes.find((r) => r.slug === slug);
  if (!recipe && catalog.unavailable) {
    throw new Error("Receitas temporariamente indisponíveis.");
  }
  return recipe;
}
export async function resolveTerm(slug: string) {
  const catalog = await culinaryCatalog();
  const term = catalog.terms.find((t) => t.slug === slug);
  if (!term && catalog.unavailable) {
    throw new Error("Dicionário temporariamente indisponível.");
  }
  return term
    ? { ...term, related: term.related.filter((s) => catalog.terms.some((t) => t.slug === s)) }
    : undefined;
}
