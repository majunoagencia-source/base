import { createFileRoute, Link } from "@tanstack/react-router";
import { courseCatalog } from "@/lib/learning";
export const Route = createFileRoute("/academia")({
  loader: courseCatalog,
  head: () => ({
    meta: [
      { title: "Academia BASE — Aprender a cozinha" },
      {
        name: "description",
        content:
          "Cursos e trilhas de aprendizagem em gastronomia. Conhecimento da técnica à prática.",
      },
    ],
  }),
  errorComponent: () => (
    <main className="editorial-wrap section-space">
      <h1 className="text-4xl">Academia BASE</h1>
      <p className="mt-5">Não foi possível consultar os cursos. Tente novamente mais tarde.</p>
    </main>
  ),
  component: Academy,
});
function Academy() {
  const courses = Route.useLoaderData();
  return (
    <main className="editorial-wrap section-space">
      <p className="eyebrow text-terracotta-strong">Formação de repertório</p>
      <h1 className="mt-3 text-5xl text-forest">Academia BASE</h1>
      <p className="mt-5 max-w-2xl leading-relaxed">
        A cozinha em profundidade: cursos, módulos e aulas para construir conhecimento. Nenhum
        certificado ou acesso pago é emitido sem seus requisitos.
      </p>
      {courses.length > 0 ? (
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              className="border-t border-border pt-6"
              to="/cursos/$slug"
              params={{ slug: course.slug }}
            >
              <p className="eyebrow text-terracotta-strong">
                {course.access_level === "public" ? "Acesso gratuito" : "Clube BASE"}
              </p>
              <h2 className="my-4 text-3xl">{course.title}</h2>
              <p className="leading-relaxed text-muted-foreground">{course.description}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-10 bg-cream p-8">
          <h2 className="text-3xl">O acervo está em preparação.</h2>
          <p className="mt-4">
            Nenhum curso foi publicado ainda. As primeiras trilhas estão planejadas abaixo; não são
            matrículas abertas.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              "Fundamentos da gastronomia",
              "Ciência dos alimentos",
              "Métodos de cocção",
              "Técnicas de corte",
              "Gastronomia brasileira",
              "Panificação artesanal",
              "Quitandas & Quitutes",
              "Gastronomia funcional",
              "Gestão de restaurantes",
            ].map((name) => (
              <li key={name} className="border-b border-border py-2">
                {name} <span className="text-xs text-muted-foreground">· em estruturação</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
