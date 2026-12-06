import { createFileRoute, notFound } from "@tanstack/react-router";
import { portalCatalog, safePortalImage, safePortalLink } from "@/lib/portal";
export const Route = createFileRoute("/profissionais/$slug")({
  loader: async ({ params }) => {
    const data = await portalCatalog();
    if (data.unavailable) throw new Error("Perfis indisponíveis");
    const item = data.items.find((i) => i.kind === "professional" && i.slug === params.slug);
    if (!item) throw notFound();
    return item;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: (loaderData?.title ?? "Profissional") + " — BASE" },
      { name: "description", content: loaderData?.description.slice(0, 160) ?? "" },
      ...(loaderData?.demonstration ? [{ name: "robots", content: "noindex,follow" }] : []),
    ],
  }),
  notFoundComponent: () => (
    <main className="magazine-section">
      <h1>Perfil não encontrado</h1>
      <a href="/profissionais">Conhecer os profissionais da BASE</a>
    </main>
  ),
  component: function ProfessionalPage() {
    const item = Route.useLoaderData();
    const href = safePortalLink(item.href);
    return (
      <main className="magazine-section portal-v2">
        <a href="/profissionais" className="text-link">
          ← Chefs & cozinheiros
        </a>
        <header className="magazine-section-hero mt-6">
          <div>
            <p className="portal-eyebrow">{item.subtitle}</p>
            <h1>{item.title}</h1>
            {item.location && <p>{item.location}</p>}
            {item.demonstration && (
              <p className="portal-notice">
                Perfil demonstrativo · fotografia ilustrativa. Não representa uma pessoa verificada.
              </p>
            )}
          </div>
          <img src={safePortalImage(item.image)} alt={item.title} width="1000" height="900" />
        </header>
        <section className="magazine-section-empty">
          <h2>História & especialidades</h2>
          {item.description
            .split("\n")
            .filter(Boolean)
            .map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          {href && <a href={href}>Conhecer publicações relacionadas →</a>}
        </section>
      </main>
    );
  },
});
