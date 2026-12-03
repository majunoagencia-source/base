import { describe, expect, it } from "vitest";
import { articles } from "@/content/articles";
import { terms, getTerm } from "@/content/dictionary";
import { getSection } from "@/content/sections";

describe("Catálogo de apresentação", () => {
  it("não publica links de termos relacionados sem destino", () => {
    for (const term of terms) {
      for (const related of term.related) {
        expect(getTerm(related), `${term.slug} → ${related}`).toBeDefined();
      }
    }
  });
  it("mantém artigos em seções existentes e slugs únicos", () => {
    expect(new Set(articles.map((a) => a.slug)).size).toBe(articles.length);
    for (const article of articles) {
      expect(getSection(article.section)).toBeDefined();
    }
  });
});
