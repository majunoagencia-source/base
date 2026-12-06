import { createFileRoute } from "@tanstack/react-router";
import { publishedArticles } from "@/lib/editorial";
import { culinaryCatalog } from "@/lib/culinary";
import { portalCatalog } from "@/lib/portal";
import { PortalHome } from "@/components/home/PortalHome";
export const Route = createFileRoute("/")({
  loader: async () => {
    const [editorial, culinary, portal] = await Promise.all([
      publishedArticles(),
      culinaryCatalog(),
      portalCatalog(),
    ]);
    return { editorial, culinary, portal };
  },
  head: () => ({
    meta: [
      { title: "BASE — Gastronomia para aprender com gosto" },
      {
        name: "description",
        content:
          "Receitas, cursos, histórias e pessoas que fazem a cozinha acontecer. Descubra a nova BASE — Portal Gastronômico.",
      },
      { property: "og:title", content: "BASE — Portal Gastronômico" },
    ],
  }),
  component: function IndexPage() {
    const { editorial, culinary, portal } = Route.useLoaderData();
    return (
      <PortalHome
        items={portal.items}
        settings={portal.settings}
        recipes={culinary.recipes}
        articles={
          editorial.featured.length
            ? [
                ...editorial.featured,
                ...editorial.articles.filter(
                  (article) => !editorial.featured.some((feature) => feature.slug === article.slug),
                ),
              ]
            : editorial.articles
        }
        unavailable={portal.unavailable}
      />
    );
  },
});
