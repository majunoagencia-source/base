import { createFileRoute, Link } from "@tanstack/react-router";
import { courseCatalog } from "@/lib/learning";
import { portalCatalog } from "@/lib/portal";
import { ShowcaseCard } from "@/components/home/PortalHome";
export const Route = createFileRoute("/academia")({
  loader: async () => {
    const [courses, portal] = await Promise.all([courseCatalog(), portalCatalog()]);
    return { courses, portal };
  },
  head: () => ({
    meta: [
      { title: "Academia BASE — Aprenda com gosto" },
      {
        name: "description",
        content: "Cursos e novas descobertas para ampliar seu repertório na cozinha.",
      },
    ],
  }),
  errorComponent: () => (
    <main className="magazine-section">
      <h1>Academia BASE</h1>
      <p>Não foi possível consultar os cursos agora. Tente novamente.</p>
    </main>
  ),
  component: function AcademyPage() {
    const { courses, portal } = Route.useLoaderData();
    return (
      <main className="magazine-section portal-v2">
        <header className="magazine-section-hero">
          <div>
            <p className="portal-eyebrow">ACADEMIA BASE</p>
            <h1>Seu repertório merece novos ingredientes.</h1>
            <p>
              Conhecimento da técnica à prática, no seu ritmo. Explore os cursos publicados e
              conheça a apresentação do próximo catálogo.
            </p>
          </div>
          <img
            src="/base/course.jpg"
            alt="Preparação culinária em imagem ilustrativa"
            width="1000"
            height="700"
          />
        </header>
        <h2 className="mb-6 font-sans text-3xl font-bold">Cursos publicados</h2>
        {courses.length ? (
          <div className="magazine-section-grid">
            {courses.map((course) => (
              <article className="magazine-section-card" key={course.id}>
                <Link to="/cursos/$slug" params={{ slug: course.slug }}>
                  <img
                    src="/base/course.jpg"
                    alt="Imagem ilustrativa do curso"
                    width="640"
                    height="440"
                  />
                  <div>
                    <small>
                      {course.access_level === "public"
                        ? "Acesso gratuito"
                        : "Conteúdo do Clube BASE"}
                    </small>
                    <h2>{course.title}</h2>
                    <p>{course.description}</p>
                    <span className="portal-card-action">Ver programa e aulas ↗</span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="magazine-section-empty">
            As primeiras aulas estão sendo preparadas. Ainda não há curso publicado.
          </p>
        )}
        <h2 className="my-8 font-sans text-3xl font-bold">
          Uma prévia das próximas possibilidades
        </h2>
        <p className="mb-6 text-sm">
          Cards de demonstração. Valores e cargas horárias ilustrativos; não representam matrículas
          abertas.
        </p>
        <div className="magazine-section-grid">
          {portal.items
            .filter((i) => i.kind === "course" && i.demonstration)
            .map((item) => (
              <ShowcaseCard item={item} key={item.id} />
            ))}
        </div>
      </main>
    );
  },
});
