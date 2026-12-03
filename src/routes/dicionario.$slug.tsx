import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { resolveTerm } from "@/lib/culinary";
import { FavoriteButton } from "@/components/site/FavoriteButton";
export const Route = createFileRoute("/dicionario/$slug")({
  loader: async ({ params }) => {
    const t = await resolveTerm(params.slug);
    if (!t) {
      throw notFound();
    }
    return t;
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.seoTitle || loaderData.term} — Dicionário BASE`
          : "Termo — BASE",
      },
      { name: "description", content: loaderData?.seoDescription || loaderData?.short || "" },
      { property: "og:title", content: loaderData?.term ?? "BASE" },
      { property: "og:description", content: loaderData?.short ?? "" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  notFoundComponent: () => <main className="p-20 text-center">Termo não encontrado.</main>,
  errorComponent: () => <main className="p-20 text-center">Erro ao carregar.</main>,
  component: function TermPage() {
    const t = Route.useLoaderData();
    return (
      <main className="mx-auto max-w-2xl px-5 py-12">
        <Link to="/dicionario" className="text-sm">
          Voltar ao dicionário
        </Link>
        <p className="eyebrow mt-6 text-terracotta-strong">
          {t.category} · {t.demonstration ? "Verbete demonstrativo" : "Dicionário BASE"}
        </p>
        <h1 className="mt-2 text-5xl">{t.term}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{t.short}</p>
        <div className="mt-5">
          <FavoriteButton kind="termo" slug={t.slug} title={t.term} />
        </div>
        <div className="mt-6 space-y-4 text-lg">
          {t.definition.map((d) => (
            <p key={d}>{d}</p>
          ))}
        </div>
        {t.etymology && (
          <section className="mt-7">
            <h2 className="text-2xl">Etimologia</h2>
            <p>{t.etymology}</p>
          </section>
        )}
        {!!t.references?.length && (
          <section className="mt-7">
            <h2 className="text-2xl">Referências</h2>
            <ul>
              {t.references.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>
        )}
        <ul className="mt-8 flex flex-wrap gap-3">
          {t.related.map((s) => (
            <li key={s}>
              <Link to="/dicionario/$slug" params={{ slug: s }} className="underline">
                {s}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    );
  },
});
