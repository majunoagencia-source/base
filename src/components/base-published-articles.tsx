import { useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { getSupabase } from "../lib/supabase";
import { articleSchema, covers, sections, type Article } from "../lib/editorial";

export function PublishedArticles(): ReactNode {
  const [articles, setArticles] = useState<Article[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    async function load(): Promise<void> {
      try {
        const result = await getSupabase().from("articles").select("id,slug,title,dek,section,kicker,author_name,status,access_level,body,tags,cover_key,reading_minutes,seo_title,seo_description,published_at").eq("status", "published").eq("access_level", "public").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(24);
        if (result.error !== null) { throw new Error(result.error.message); }
        const parsed = z.array(articleSchema).parse(result.data);
        if (active) { setArticles(parsed); }
      } catch { if (active) { setFailed(true); } }
    }
    void load();
    return () => { active = false; };
  }, []);
  if (failed) { return <p className="base-note" role="status">Não foi possível carregar as novas publicações. A edição de apresentação continua disponível.</p>; }
  if (articles.length === 0) { return null; }
  return <section className="base-section" id="publicacoes"><div className="base-heading"><p className="base-kicker">Direto da redação</p><h2>Últimas publicações.</h2></div><div className="base-three">{articles.map((article) => <article key={article.id} className="base-article"><img className="base-photo" src={covers[article.cover_key]?.url ?? "/base/cover.jpg"} alt="" width={720} height={405} loading="lazy" /><p className="base-kicker">{sections[article.section] ?? article.kicker} · {article.reading_minutes} min</p><h3>{article.title}</h3><p>{article.dek}</p><p className="base-note">Por {article.author_name}</p><details><summary>Ler matéria</summary>{article.body.map((block, index) => block.type === "h2" ? <h4 key={index}>{block.text}</h4> : block.type === "quote" ? <blockquote key={index}>{block.text}</blockquote> : <p key={index}>{block.text}</p>)}</details></article>)}</div></section>;
}
