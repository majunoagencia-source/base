import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { kindLabel, search, normalize } from "@/lib/search";
import { culinaryCatalog, culinarySearch } from "@/lib/culinary";
import { recipes } from "@/content/recipes";
import { terms } from "@/content/dictionary";
import type { Recipe, DictionaryTerm, Article } from "@/content/types";
import { publishedArticles } from "@/lib/editorial";
import { ResultLink } from "./ResultLink";

export function SearchPanel({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const listId = useId();
  const [culinary, setCulinary] = useState<{
    recipes: Array<Recipe>;
    terms: Array<DictionaryTerm>;
  }>({
    recipes,
    terms,
  });
  const [live, setLive] = useState<Array<Article>>([]);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let active = true;
    void Promise.all([publishedArticles(), culinaryCatalog()]).then(([result, catalog]) => {
      if (active) {
        setLive(result.articles);
        setCulinary(catalog);
        setUnavailable(result.unavailable || catalog.unavailable);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const results = useMemo(() => {
    const candidates = search(q);
    const local = live.length > 0 ? [] : candidates.filter((r) => r.kind === "artigo");
    if (!q.trim()) {
      return local;
    }
    const words = normalize(q).split(/\s+/);
    const published = live
      .filter((a) =>
        words.every((w) =>
          normalize(a.title + " " + a.dek + " " + a.body.map((b) => b.text).join(" ")).includes(w),
        ),
      )
      .map((a) => ({ kind: "artigo" as const, slug: a.slug, title: a.title, summary: a.dek }));
    return [
      ...published,
      ...culinarySearch(q, culinary),
      ...local.filter((r) => !published.some((p) => p.kind === r.kind && p.slug === r.slug)),
    ].slice(0, 8);
  }, [q, live, culinary]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div role="search" className="border-y border-border bg-background">
      <div className="mx-auto max-w-3xl px-5 py-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) {
              onClose();
              void navigate({ to: "/busca", search: { q: q.trim() } });
            }
          }}
          className="flex items-center gap-3 border-b border-foreground/40 pb-2"
        >
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <label htmlFor="busca-global" className="sr-only">
            Buscar na BASE
          </label>
          <input
            id="busca-global"
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
            }}
            placeholder="Buscar artigos, receitas e termos"
            aria-controls={listId}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent font-serif text-2xl placeholder:text-muted-foreground focus:outline-hidden"
          />
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 p-1"
            aria-label="Fechar busca"
          >
            <X className="size-5" aria-hidden />
          </button>
        </form>
        <div id={listId} aria-live="polite" className="mt-4">
          {unavailable && (
            <p className="mb-4 text-sm">
              Busca ao vivo indisponível; pesquisando a edição de apresentação.
            </p>
          )}
          {q.trim() && results.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum resultado para “{q}” na edição de apresentação.
            </p>
          )}
          {results.length > 0 && (
            <ul className="divide-y divide-border">
              {results.map((r) => (
                <li key={`${r.kind}-${r.slug}`}>
                  <ResultLink
                    result={r}
                    onClick={onClose}
                    className="block py-3 hover:text-terracotta-strong"
                  >
                    <span className="eyebrow text-terracotta-strong">{kindLabel[r.kind]}</span>
                    <span className="mt-1 block font-serif text-lg leading-snug">{r.title}</span>
                  </ResultLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
