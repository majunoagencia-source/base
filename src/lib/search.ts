import { articles } from "@/content/articles";
import { recipes } from "@/content/recipes";
import { terms } from "@/content/dictionary";

export type SearchResult =
  | { kind: "artigo"; slug: string; title: string; summary: string }
  | { kind: "receita"; slug: string; title: string; summary: string }
  | { kind: "termo"; slug: string; title: string; summary: string };

/** Remove acentos e caixa para comparação ("Dendê" ~ "dende"). */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/g, "")
    .toLowerCase()
    .trim();
}

type Indexed = { result: SearchResult; title: string; body: string };

const index: Array<Indexed> = [
  ...articles.map((a) => ({
    result: { kind: "artigo" as const, slug: a.slug, title: a.title, summary: a.dek },
    title: normalize(a.title),
    body: normalize([a.dek, a.kicker, ...a.tags, ...a.body.map((b) => b.text)].join(" ")),
  })),
  ...recipes.map((r) => ({
    result: { kind: "receita" as const, slug: r.slug, title: r.title, summary: r.dek },
    title: normalize(r.title),
    body: normalize([r.dek, r.origin, ...r.tags, ...r.ingredients.map((i) => i.name)].join(" ")),
  })),
  ...terms.map((t) => ({
    result: { kind: "termo" as const, slug: t.slug, title: t.term, summary: t.short },
    title: normalize(t.term),
    body: normalize([t.short, t.category, ...t.definition].join(" ")),
  })),
];

/** Todas as palavras da busca precisam aparecer; título pesa mais que corpo. */
export function search(query: string, limit = 20): Array<SearchResult> {
  const words = normalize(query)
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) {
    return [];
  }
  const scored: Array<{ r: SearchResult; score: number }> = [];
  for (const item of index) {
    let score = 0;
    let all = true;
    for (const w of words) {
      const inTitle = item.title.includes(w);
      const inBody = item.body.includes(w);
      if (!inTitle && !inBody) {
        all = false;
        break;
      }
      score += inTitle ? 10 : 1;
      if (item.title.startsWith(w)) {
        score += 5;
      }
    }
    if (all) {
      scored.push({ r: item.result, score });
    }
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.r);
}

export const kindLabel: Record<SearchResult["kind"], string> = {
  artigo: "Artigo",
  receita: "Receita",
  termo: "Dicionário",
};
