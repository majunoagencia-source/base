import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { getSection } from "@/content/sections";
import { articles } from "@/content/articles";
import { culinaryCatalog } from "@/lib/culinary";
import "@/components/home/portal.css";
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
    if (params.slug === "selecao") throw redirect({ to: "/selecao" });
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
    const live = s.live.articles.filter((a) => a.section === s.slug);
    const local = articles.filter((a) => a.section === s.slug);
    const selected = live.length ? live : local;
    const items =
      s.slug === "receitas"
        ? (s.culinary?.recipes ?? []).map((r) => ({
            title: r.title,
            summary: r.dek,
            href: "/receitas/" + r.slug,
            image: r.image.src,
            alt: r.image.alt,
            demo: !!r.demonstration,
          }))
        : selected.map((a) => ({
            title: a.title,
            summary: a.dek,
            href: "/artigos/" + a.slug,
            image: a.image.src,
            alt: a.image.alt,
            demo: !live.length,
          }));
    const photo =
      s.slug === "receitas"
        ? "escargots"
        : s.slug === "historia"
          ? "feijoada"
          : s.slug === "ciencia"
            ? "science"
            : s.slug === "conversas-a-mesa"
              ? "chef"
              : "knife";
    return (
      <main className="magazine-section portal-v2">
        <header className="magazine-section-hero">
          <div>
            <p className="portal-eyebrow">BASE · SUA REVISTA DE GASTRONOMIA</p>
            <h1>{s.name}</h1>
            <p>{s.description}</p>
          </div>
          <img
            src={"/base/" + photo + ".jpg"}
            alt={"Imagem ilustrativa de " + s.name.toLowerCase()}
            width="1100"
            height="700"
          />
        </header>
        {(s.live.unavailable || s.culinary?.unavailable) && (
          <p role="status" className="portal-notice">
            Conteúdo ao vivo indisponível. Apresentação editorial identificada abaixo.
          </p>
        )}
        {s.status === "futuro" ? (
          <section className="magazine-section-empty">
            <h2>Uma nova descoberta está a caminho.</h2>
            <p>
              Esta seção está em preparação. Enquanto isso, tem muita coisa para explorar na BASE.
            </p>
            <a href="/secao/receitas">Descubra uma receita →</a>
          </section>
        ) : items.length ? (
          <div className="magazine-section-grid" data-count={items.length}>
            {items.map((item) => (
              <article key={item.href} className="magazine-section-card">
                <a href={item.href}>
                  <img src={item.image} alt={item.alt} width="640" height="440" loading="lazy" />
                  <div>
                    <small>{item.demo ? "Edição de apresentação" : "Publicado na BASE"}</small>
                    <h2>{item.title}</h2>
                    <p>{item.summary}</p>
                    <span className="portal-card-action">
                      Abrir {s.slug === "receitas" ? "receita" : "matéria"} ↗
                    </span>
                  </div>
                </a>
              </article>
            ))}
          </div>
        ) : (
          <section className="magazine-section-empty">
            <h2>As próximas histórias estão no forno.</h2>
            <p>
              A redação ainda não publicou conteúdo nesta seção. Conheça outros sabores enquanto
              preparamos essa edição.
            </p>
            <a href="/">Explore a revista →</a>
          </section>
        )}
      </main>
    );
  },
});
