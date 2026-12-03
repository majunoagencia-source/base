import { createFileRoute, notFound } from "@tanstack/react-router";
import { resolveArticle } from "@/lib/editorial";
import { FavoriteButton } from "@/components/site/FavoriteButton";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { PremiumArticleReader, ArticleBody } from "@/components/site/PremiumArticleReader";
import { StructuredData } from "@/components/site/StructuredData";
export const Route = createFileRoute("/artigos/$slug")({
  loader: async ({ params }) => {
    const a = await resolveArticle(params.slug);
    if (!a) {
      throw notFound();
    }
    return a;
  },
  head: ({ loaderData: result }) => {
    const loaderData = result?.article;
    return {
      meta: [
        {
          title: loaderData ? `${loaderData.seoTitle || loaderData.title} — BASE` : "Artigo — BASE",
        },
        { name: "description", content: loaderData?.seoDescription || loaderData?.dek || "" },
        { property: "og:title", content: loaderData?.title ?? "BASE" },
        { property: "og:description", content: loaderData?.dek ?? "" },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  notFoundComponent: () => <main className="p-20 text-center">Artigo não encontrado.</main>,
  errorComponent: () => <main className="p-20 text-center">Erro ao carregar.</main>,
  component: ArticlePage,
});
function ArticlePage() {
  const { article: a, restricted } = Route.useLoaderData();
  return (
    <main>
      <article className="mx-auto max-w-3xl px-5 py-12">
        <Breadcrumbs
          items={[
            { label: "Início", to: "/" },
            { label: a.kicker, section: a.section },
            { label: a.title },
          ]}
        />
        <StructuredData
          value={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: a.title,
            isAccessibleForFree: !restricted,
            description: a.dek,
            inLanguage: "pt-BR",
            author: { "@type": "Organization", name: a.author },
            articleSection: a.kicker,
          }}
        />
        <p className="eyebrow text-terracotta-strong">
          {a.kicker} · {a.publishedLabel}
        </p>
        <h1 className="mt-4 text-4xl leading-tight md:text-6xl">{a.title}</h1>
        <p className="mt-6 text-lg text-muted-foreground">{a.dek}</p>
        <p className="mt-4 text-sm">
          {a.author} · {a.readingMinutes} min
        </p>
        <div className="mt-5">
          <FavoriteButton kind="artigo" slug={a.slug} title={a.title} />
        </div>
        <img
          src={a.image.src}
          alt={a.image.alt}
          width={a.image.width}
          height={a.image.height}
          className="mt-8 h-auto w-full"
        />
        {restricted ? (
          <PremiumArticleReader key={a.slug} slug={a.slug} />
        ) : (
          <ArticleBody article={a} />
        )}
      </article>
    </main>
  );
}
