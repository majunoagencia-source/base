import { describe, expect, it } from "vitest";
import { articles } from "@/content/articles";
import { homeFeed } from "@/lib/home-feed";
const live = (index: number, slug: string) => ({
  ...articles[index]!,
  slug,
  title: `Publicação ${slug}`,
  author: "Autora publicada",
});
describe("Homepage editorial", () => {
  it("usa a publicação mais recente como capa sem exigir um destaque manual", () => {
    const article = live(2, "artigo-real");
    const feed = homeFeed([article], []);
    expect(feed.cover).toEqual(article);
    expect(feed.demo).toBe(false);
    expect(feed.latest).toEqual([]);
    expect(feed.history).toBeUndefined();
    expect(feed.science).toBeUndefined();
    expect(feed.table).toBeUndefined();
  });
  it("respeita destaques sem duplicar a capa nem completar com demonstrações", () => {
    const recent = live(2, "recente"),
      feature = live(0, "destaque");
    const feed = homeFeed([recent, feature], [feature, feature]);
    expect(feed.cover.slug).toBe("destaque");
    expect(feed.latest.map((a) => a.slug)).toEqual(["recente"]);
    expect(feed.history?.slug).toBe("destaque");
  });
  it("escolhe ciência e conversas pelo conteúdo publicado, sem índices fixos", () => {
    const science = live(3, "ciencia-real"),
      table = live(4, "conversa-real");
    const feed = homeFeed([science, table], []);
    expect(feed.science).toEqual(science);
    expect(feed.table).toEqual(table);
    expect(feed.column).toBeUndefined();
  });
  it("mantém a apresentação identificada somente quando não há artigos reais", () => {
    const feed = homeFeed([], []);
    expect(feed.demo).toBe(true);
    expect(feed.cover).toEqual(articles[0]);
  });
});
