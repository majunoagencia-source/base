import { siteOrigin } from "@/lib/seo";
import { useState } from "react";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { resolveRecipe } from "@/lib/culinary";
import { clampServings, formatQuantity, scaleQuantity } from "@/lib/scale";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { StructuredData } from "@/components/site/StructuredData";
import { FavoriteButton } from "@/components/site/FavoriteButton";
export const Route = createFileRoute("/receitas/$slug")({
  loader: async ({ params }) => {
    const r = await resolveRecipe(params.slug);
    if (!r) {
      throw notFound();
    }
    return r;
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData ? `${loaderData.seoTitle || loaderData.title} — BASE` : "Receita — BASE",
      },
      { name: "description", content: loaderData?.seoDescription || loaderData?.dek || "" },
      { property: "og:title", content: loaderData?.title ?? "BASE" },
      { property: "og:description", content: loaderData?.dek ?? "" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  notFoundComponent: () => <main className="p-20 text-center">Receita não encontrada.</main>,
  errorComponent: () => <main className="p-20 text-center">Erro ao carregar.</main>,
  component: RecipePage,
});
function RecipePage() {
  const r = Route.useLoaderData();
  const [servings, setServings] = useState(r.baseServings);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [ingredientsDone, setIngredientsDone] = useState<Record<string, boolean>>({});
  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <Breadcrumbs
        items={[
          { label: "Início", to: "/" },
          { label: "Receitas", section: "receitas" },
          { label: r.title },
        ]}
      />
      <StructuredData
        value={{
          "@context": "https://schema.org",
          "@type": "Recipe",
          name: r.title,
          description: r.dek,
          recipeCuisine: r.origin,
          image: new URL(r.image.src, siteOrigin).href,
          recipeYield: `${r.baseServings} porções`,
          prepTime: `PT${r.prepMinutes}M`,
          cookTime: `PT${r.cookMinutes}M`,
          totalTime: `PT${r.prepMinutes + r.cookMinutes + (r.restMinutes ?? 0)}M`,
          recipeIngredient: r.ingredients.map(
            (i) => `${formatQuantity(i.quantity, i.unit)} ${i.name}`,
          ),
          recipeInstructions: r.steps.map((s) => ({ "@type": "HowToStep", text: s.text })),
        }}
      />
      <p className="eyebrow text-terracotta-strong">
        {r.demonstration ? "Receita demonstrativa" : "Receita BASE"} · {r.origin}
      </p>
      <h1 className="mt-4 text-4xl md:text-6xl">{r.title}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{r.dek}</p>
      {r.author && <p className="mt-3 text-sm">Por {r.author}</p>}
      <p className="mt-3 text-sm">
        {r.prepMinutes} min de preparo · {r.cookMinutes} min de cocção · {r.restMinutes ?? 0} min de
        descanso · {r.difficulty}
      </p>
      <div className="mt-5">
        <FavoriteButton kind="receita" slug={r.slug} title={r.title} />
      </div>
      <div className="mt-7 flex flex-wrap gap-5">
        <Link className="editorial-button" to="/cozinha/$slug" params={{ slug: r.slug }}>
          Abrir Modo Cozinha
        </Link>
        <Link
          className="text-link self-center"
          to="/compras"
          search={{ r: `${r.slug}:${servings}` }}
        >
          Gerar lista de compras
        </Link>
        <button
          type="button"
          className="text-link"
          onClick={() => {
            window.print();
          }}
        >
          Imprimir receita
        </button>
      </div>
      <img
        src={r.image.src}
        alt={r.image.alt}
        width={r.image.width}
        height={r.image.height}
        className="mt-8 h-auto w-full"
      />
      <div className="mt-10 grid gap-10 md:grid-cols-[1fr_1.4fr]">
        <section aria-labelledby="ing">
          <h2 id="ing" className="text-3xl">
            Ingredientes
          </h2>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              className="border px-3 py-1"
              aria-label="Menos porções"
              onClick={() => {
                setServings((s) => clampServings(s - 1));
              }}
            >
              −
            </button>
            <span aria-live="polite">{servings} porções</span>
            <button
              type="button"
              className="border px-3 py-1"
              aria-label="Mais porções"
              onClick={() => {
                setServings((s) => clampServings(s + 1));
              }}
            >
              +
            </button>
          </div>
          <ul className="mt-4 divide-y divide-border">
            {r.ingredients.map((i) => (
              <li key={i.id} className="py-2">
                <label className="flex gap-3 py-1">
                  <input
                    type="checkbox"
                    checked={!!ingredientsDone[i.id]}
                    onChange={(e) => {
                      setIngredientsDone((d) => ({ ...d, [i.id]: e.target.checked }));
                    }}
                    aria-label={`Separar ${i.name}`}
                  />
                  <span className={ingredientsDone[i.id] ? "line-through opacity-60" : ""}>
                    <strong>
                      {formatQuantity(scaleQuantity(i, r.baseServings, servings), i.unit)}
                    </strong>{" "}
                    {i.name}
                    {i.group ? ` · ${i.group}` : ""}
                    {i.scalable === false ? " · quantidade fixa" : ""}
                    {i.quantity === null ? " · a gosto" : ""}
                    {i.note ? ` (${i.note})` : ""}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            {r.allergens?.length
              ? "Alergênicos informados: " + r.allergens.join(", ") + "."
              : "Alergênicos não informados pelo autor. Confira os ingredientes e riscos de contaminação cruzada."}{" "}
            Tempos não escalam com as porções. Quantidades fixas permanecem iguais; confira as
            observações.
          </p>
        </section>
        <section aria-labelledby="modo">
          <h2 id="modo" className="text-3xl">
            Modo de preparo
          </h2>
          <ol className="mt-4 space-y-4">
            {r.steps.map((s, n) => (
              <li key={s.id}>
                <label className="flex gap-3">
                  <input
                    type="checkbox"
                    checked={!!done[s.id]}
                    onChange={(e) => {
                      setDone((d) => ({ ...d, [s.id]: e.target.checked }));
                    }}
                    className="mt-1.5"
                  />
                  <span className={done[s.id] ? "line-through opacity-60" : ""}>
                    {n + 1}. {s.text}
                  </span>
                </label>
              </li>
            ))}
          </ol>
          <ul className="mt-8 text-sm text-muted-foreground">
            {r.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      </div>
      {!!r.equipment?.length && (
        <section className="mt-9">
          <h2 className="text-3xl">Equipamentos</h2>
          <ul>
            {r.equipment.map((e) => (
              <li key={e} className="break-words">
                {e}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!r.references?.length && (
        <section className="mt-9">
          <h2 className="text-3xl">Referências</h2>
          <ul>
            {r.references.map((e) => (
              <li key={e} style={{ overflowWrap: "anywhere" }}>
                {e}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
