import type { Article } from "@/content/types";
import { articles as presentation } from "@/content/articles";

/** Once real articles exist, never pad editorial sections with demonstration stories. */
export function homeFeed(published: Array<Article>, featured: Array<Article>) {
  const live = [...featured, ...published].filter(
    (article, index, all) => all.findIndex((a) => a.slug === article.slug) === index,
  );
  const demo = live.length === 0;
  const pool = demo ? presentation : live;
  const cover = pool[0]!;
  return {
    demo,
    cover,
    latest: pool.filter((a) => a.slug !== cover.slug).slice(0, 6),
    history:
      pool.find((a) => a.section === "historia" && a.slug !== cover.slug) ??
      pool.find((a) => a.section === "historia"),
    science: pool.find((a) => a.section === "ciencia"),
    table: pool.find((a) => a.section === "conversas-a-mesa"),
    column: pool.find((a) => a.section === "colunas"),
  };
}
