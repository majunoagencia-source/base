import type { ReactNode } from "react";
import type { Article } from "@/content/types";

export function PublishedArticles({
  articles,
  unavailable,
}: {
  articles: Array<Article>;
  unavailable: boolean;
}): ReactNode {
  if (unavailable) {
    return (
      <p className="base-note" role="status">
        Não foi possível carregar as novas publicações. A edição de apresentação continua
        disponível.
      </p>
    );
  }
  if (articles.length === 0) {
    return null;
  }
  return (
    <section className="base-section" id="publicacoes">
      <div className="base-heading">
        <p className="base-kicker">Direto da redação</p>
        <h2>Últimas publicações.</h2>
      </div>
      <div className="base-three">
        {articles.map((article) => (
          <article key={article.slug} className="base-article">
            <img
              className="base-photo"
              src={article.image.src}
              alt={article.image.alt}
              width={720}
              height={405}
              loading="lazy"
            />
            <p className="base-kicker">
              {article.kicker} · {article.readingMinutes} min
            </p>
            <h3>
              <a href={"/artigos/" + article.slug}>{article.title}</a>
            </h3>
            <p>{article.dek}</p>
            <p className="base-note">Por {article.author}</p>
            <a className="base-text-link" href={"/artigos/" + article.slug}>
              Ler matéria
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
