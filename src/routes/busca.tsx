import { createFileRoute } from "@tanstack/react-router";
import { kindLabel, search, normalize } from "@/lib/search";
import { culinaryCatalog, culinarySearch } from "@/lib/culinary";
import { publishedArticles } from "@/lib/editorial";
import { articles } from "@/content/articles";
import { ResultLink } from "@/components/site/ResultLink";
export const Route = createFileRoute("/busca")({
  loader: async () => {
    const [editorial, culinary] = await Promise.all([publishedArticles(), culinaryCatalog()]);
    return { ...editorial, culinary };
  },
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s["q"] === "string" ? s["q"] : "" }),
  head: () => ({
    meta: [
      { title: "Busca — BASE" },
      { name: "description", content: "Busca nos conteúdos da BASE." },
      { property: "og:title", content: "Busca — BASE" },
      { property: "og:description", content: "Busca nos conteúdos da BASE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Busca,
});
function Busca() {
  const { q } = Route.useSearch();
  const live = Route.useLoaderData();
  const words = normalize(q).split(/\s+/).filter(Boolean);
  const published = live.articles
    .filter((a) =>
      words.every((w) =>
        normalize(a.title + " " + a.dek + " " + a.body.map((b) => b.text).join(" ")).includes(w),
      ),
    )
    .map((a) => ({ kind: "artigo" as const, slug: a.slug, title: a.title, summary: a.dek }));
  const candidates = q.trim()
    ? search(q)
    : articles.map((a) => ({
        kind: "artigo" as const,
        slug: a.slug,
        title: a.title,
        summary: a.dek,
      }));
  const local = live.articles.length > 0 ? [] : candidates.filter((r) => r.kind === "artigo");
  const culinary = culinarySearch(q, live.culinary);
  const results = [
    ...published,
    ...culinary,
    ...local.filter((r) => !published.some((p) => p.kind === r.kind && p.slug === r.slug)),
  ];
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-5xl">Busca</h1>
      {(live.unavailable || live.culinary.unavailable) && (
        <p role="status" className="mt-4 text-sm">
          A busca no conteúdo ao vivo está indisponível. Os resultados abaixo são da edição de
          apresentação.
        </p>
      )}
      <form className="mt-8 flex items-end gap-4" action="/busca" method="get">
        <label htmlFor="q" className="sr-only">
          Termo
        </label>
        <input
          key={q}
          id="q"
          name="q"
          defaultValue={q}
          className="w-full border-b border-foreground/40 bg-transparent py-2 font-serif text-2xl focus:outline-hidden"
          placeholder="Buscar"
        />
        <button type="submit" className="editorial-button shrink-0">
          Buscar
        </button>
      </form>
      <p className="mt-3 text-sm text-muted-foreground">
        Digite um termo e clique em Buscar ou pressione Enter.
      </p>
      {q && (
        <p className="mt-6 text-sm text-muted-foreground">
          {results.length} resultado(s) para “{q}”.
        </p>
      )}
      {q.trim() && results.length === 0 && (
        <p role="status" className="mt-6">
          Nenhum conteúdo encontrado. Tente outro termo ou explore o dicionário e as receitas.
        </p>
      )}
      <ul className="mt-6 divide-y divide-border">
        {results.map((r) => (
          <li key={r.kind + r.slug}>
            <ResultLink result={r} className="block py-4">
              <span className="eyebrow text-terracotta-strong">{kindLabel[r.kind]}</span>
              <span className="block font-serif text-2xl">{r.title}</span>
              <span className="text-sm text-muted-foreground">{r.summary}</span>
            </ResultLink>
          </li>
        ))}
      </ul>
    </main>
  );
}
