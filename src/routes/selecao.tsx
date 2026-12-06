import { createFileRoute } from "@tanstack/react-router";
import { portalCatalog } from "@/lib/portal";
import { ShowcaseCard } from "@/components/home/PortalHome";
export const Route = createFileRoute("/selecao")({
  loader: portalCatalog,
  head: () => ({
    meta: [
      { title: "Seleção BASE — Achados para a cozinha" },
      {
        name: "description",
        content:
          "Utensílios e equipamentos selecionados pela BASE. Links de afiliados identificados; compra realizada nas lojas parceiras.",
      },
    ],
  }),
  component: function SelectionPage() {
    const data = Route.useLoaderData();
    const items = data.items.filter((i) => i.kind === "product");
    return (
      <main className="magazine-section portal-v2">
        <header className="magazine-section-hero">
          <div>
            <p className="portal-eyebrow">SELEÇÃO BASE</p>
            <h1>Uma cozinha cheia de possibilidades.</h1>
            <p>
              Panelas, facas e pequenos aliados. Uma vitrine de curadoria para equipar sua cozinha
              com mais intenção.
            </p>
            <p>
              Links de afiliados são identificados. Podemos receber comissão; as compras acontecem
              nas lojas parceiras.
            </p>
          </div>
          <img
            src="/base/utensils.jpg"
            alt="Utensílios ilustrativos de cozinha"
            width="1000"
            height="700"
          />
        </header>
        {data.unavailable && (
          <p role="status">Não foi possível carregar a curadoria. Tente novamente mais tarde.</p>
        )}
        <div className="magazine-section-grid" data-count={items.length}>
          {items.map((item) => (
            <ShowcaseCard item={item} key={item.id} />
          ))}
        </div>
        {!items.length && !data.unavailable && (
          <div className="magazine-section-empty">
            A próxima seleção está sendo preparada. Novos achados aparecerão aqui.
            <br />
            <a href="/secao/receitas">Enquanto isso, explore as receitas →</a>
          </div>
        )}
      </main>
    );
  },
});
