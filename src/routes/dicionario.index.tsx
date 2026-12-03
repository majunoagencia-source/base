import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { culinaryCatalog } from "@/lib/culinary";
import { normalize } from "@/lib/search";
export const Route = createFileRoute("/dicionario/")({
  loader: culinaryCatalog,
  head: () => ({
    meta: [
      { title: "Dicionário — BASE" },
      { name: "description", content: "Termos da cozinha explicados." },
      { property: "og:title", content: "Dicionário — BASE" },
      { property: "og:description", content: "Termos da cozinha explicados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dic,
});
function Dic() {
  const { terms, unavailable } = Route.useLoaderData();
  const [q, setQ] = useState("");
  const [letter, setLetter] = useState("");
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const list = terms.filter(
    (t) =>
      (!letter || normalize(t.term).toUpperCase().startsWith(letter)) &&
      normalize(t.term + " " + t.short).includes(normalize(q)),
  );
  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="text-5xl">Dicionário</h1>
      {terms.some((t) => t.demonstration) && (
        <p className="mt-4 text-sm text-muted-foreground">
          Edição de apresentação. Os verbetes cadastrados no CMS aparecerão aqui após publicação.
        </p>
      )}
      {unavailable && (
        <p role="status" className="mt-4">
          Consulta ao dicionário indisponível; exibindo a edição de apresentação.
        </p>
      )}
      <label htmlFor="dq" className="sr-only">
        Pesquisar termo
      </label>
      <input
        id="dq"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
        }}
        placeholder="Pesquisar termo"
        className="mt-6 w-full border-b border-foreground/40 bg-transparent py-2 text-xl focus:outline-hidden"
      />
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por letra">
        <button
          type="button"
          aria-pressed={!letter}
          onClick={() => {
            setLetter("");
          }}
          className="border px-2"
        >
          Todas
        </button>
        {letters.map((l) => (
          <button
            type="button"
            key={l}
            aria-pressed={letter === l}
            onClick={() => {
              setLetter(l);
            }}
            className="border px-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {l}
          </button>
        ))}
      </div>
      <ul className="mt-8 divide-y divide-border" aria-live="polite">
        {list.length === 0 && (
          <li className="py-6 text-muted-foreground">
            Nenhum termo encontrado nesta edição de apresentação. Selecione outra letra ou ajuste a
            pesquisa.
          </li>
        )}
        {list.map((t) => (
          <li key={t.slug}>
            <Link to="/dicionario/$slug" params={{ slug: t.slug }} className="block py-3">
              <span className="font-serif text-2xl">{t.term}</span>{" "}
              <span className="text-sm text-muted-foreground">— {t.short}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
