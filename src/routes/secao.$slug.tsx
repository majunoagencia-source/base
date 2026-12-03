import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { getSection } from "@/content/sections";
import { articles } from "@/content/articles";
import { culinaryCatalog } from "@/lib/culinary";
import { ResultLink } from "@/components/site/ResultLink";
import { publishedArticles } from "@/lib/editorial";
export const Route = createFileRoute("/secao/$slug")({
  loader: async ({ params }) => {
    if (params.slug === "academia") {
      throw redirect({ to: "/academia" });
    }
    if (params.slug === "biblioteca") {
      throw redirect({ to: "/biblioteca" });
    }
    if (params.slug === "clube") {
      throw redirect({ to: "/clube" });
    }
    const s = getSection(params.slug);
    if (!s) {
      throw notFound();
    }
    const live =
      s.status === "disponivel" ? await publishedArticles() : { articles: [], unavailable: false };
    const culinary = s.slug === "receitas" ? await culinaryCatalog() : null;
    return { ...s, live, culinary };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.name} — BASE` : "Seção — BASE" },
      { name: "description", content: loaderData?.description ?? "" },
      { property: "og:title", content: loaderData?.name ?? "BASE" },
      { property: "og:description", content: loaderData?.description ?? "" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  notFoundComponent: () => <main className="p-20 text-center">Seção não encontrada.</main>,
  errorComponent: () => <main className="p-20 text-center">Erro ao carregar.</main>,
  component: function SectionPage() {
    const s = Route.useLoaderData();
    const items =
      s.slug === "receitas"
        ? (s.culinary?.recipes ?? []).map((r) => ({
            kind: "receita" as const,
            slug: r.slug,
            title: r.title,
            summary: r.dek,
          }))
        : (s.live.articles.length > 0 ? s.live.articles : articles)
            .filter((a) => a.section === s.slug)
            .map((a) => ({
              kind: "artigo" as const,
              slug: a.slug,
              title: a.title,
              summary: a.dek,
            }));
    return (
      <main className="mx-auto max-w-4xl px-5 py-12">
        <h1 className="text-5xl">{s.name}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{s.description}</p>
        {(s.live.unavailable || s.culinary?.unavailable) && (
          <p role="status" className="mt-4 text-sm">
            O conteúdo ao vivo está indisponível; exibindo a edição de apresentação.
          </p>
        )}
        {s.status === "futuro" ? (
          <p className="mt-8 border-l-2 border-gold bg-muted p-4">
            Recurso futuro, previsto para a {s.phase}. Ainda não disponível.
          </p>
        ) : (
          <ul className="mt-8 divide-y divide-border">
            {items.length === 0 && (
              <li className="py-6 text-muted-foreground">Nenhuma publicação nesta seção ainda.</li>
            )}
            {items.map((r) => (
              <li key={r.slug}>
                <ResultLink result={r} className="block py-4">
                  <span className="block font-serif text-2xl">{r.title}</span>
                  <span className="text-sm text-muted-foreground">{r.summary}</span>
                </ResultLink>
              </li>
            ))}
          </ul>
        )}
      </main>
    );
  },
});
