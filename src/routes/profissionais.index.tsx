import { createFileRoute } from "@tanstack/react-router";
import { portalCatalog } from "@/lib/portal";
import { ShowcaseCard } from "@/components/home/PortalHome";
export const Route = createFileRoute("/profissionais/")({
  loader: portalCatalog,
  head: () => ({
    meta: [
      { title: "Chefs & cozinheiros — BASE" },
      {
        name: "description",
        content: "Conheça as pessoas que compartilham saberes e transformam a cozinha.",
      },
    ],
  }),
  component: function ProfessionalsPage() {
    const data = Route.useLoaderData();
    return (
      <main className="magazine-section portal-v2">
        <header className="magazine-section-hero">
          <div>
            <p className="portal-eyebrow">CHEFS & COZINHEIROS</p>
            <h1>Gente que faz a gastronomia acontecer.</h1>
            <p>
              Histórias, especialidades e saberes. Um espaço para quem cozinha, pesquisa e
              compartilha.
            </p>
          </div>
          <img
            src="/base/chef.jpg"
            alt="Retrato ilustrativo de profissional da cozinha"
            width="1000"
            height="700"
          />
        </header>
        {data.unavailable && <p role="status">Perfis temporariamente indisponíveis.</p>}
        <div
          className="magazine-section-grid"
          data-count={data.items.filter((item) => item.kind === "professional").length}
        >
          {data.items
            .filter((i) => i.kind === "professional")
            .map((item) => (
              <ShowcaseCard item={item} key={item.id} />
            ))}
        </div>
        {!data.items.some((i) => i.kind === "professional") && !data.unavailable && (
          <p className="magazine-section-empty">Os primeiros perfis estão sendo preparados.</p>
        )}
      </main>
    );
  },
});
