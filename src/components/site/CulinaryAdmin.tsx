import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { useAuth, canWrite, canEdit } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { entrySchema, recipePayloadSchema, termPayloadSchema, units } from "@/lib/culinary";
import type { CulinaryEntry } from "@/lib/culinary";
import { images } from "@/content/images";
type RecipeForm = z.infer<typeof recipePayloadSchema>;
type TermForm = z.infer<typeof termPayloadSchema>;
const recipeInitial: RecipeForm = {
  dek: "",
  author: "",
  origin: "",
  baseServings: 4,
  prepMinutes: 0,
  cookMinutes: 0,
  restMinutes: 0,
  difficulty: "Fácil",
  ingredients: [
    { id: "ingredient-1", name: "", quantity: 1, unit: "g", group: "", note: "", scalable: true },
  ],
  steps: [{ id: "step-1", text: "" }],
  notes: [],
  allergens: [],
  equipment: [],
  references: [],
  tags: [],
};
const termInitial: TermForm = {
  category: "Técnica",
  short: "",
  definition: [""],
  etymology: "",
  related: [],
  references: [],
};
function TextField({
  label,
  value,
  change,
  required = false,
  max = 240,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  required?: boolean;
  max?: number;
}) {
  return (
    <label className="block">
      {label}
      <input
        className="form-input"
        value={value}
        required={required}
        maxLength={max}
        onChange={(e) => {
          change(e.target.value);
        }}
      />
    </label>
  );
}
function LinesField({
  label,
  value,
  change,
}: {
  label: string;
  value: Array<string>;
  change: (v: Array<string>) => void;
}) {
  return (
    <label className="block">
      {label}
      <textarea
        className="form-input min-h-24"
        value={value.join("\n")}
        maxLength={80_000}
        onChange={(e) => {
          change(e.target.value.split("\n"));
        }}
      />
      <span className="text-xs text-muted-foreground">Um item por linha.</span>
    </label>
  );
}
function cleanLines(values: Array<string>) {
  return values.map((s) => s.trim()).filter(Boolean);
}
export function CulinaryAdmin() {
  const auth = useAuth();
  if (auth.loading) {
    return <main className="editorial-wrap section-space">Verificando acesso…</main>;
  }
  if (!auth.user || !canWrite(auth.roles)) {
    return (
      <main className="editorial-wrap section-space">
        <h1 className="text-4xl">Editor culinário</h1>
        <p className="my-5">
          Entre com uma conta editorial autorizada para cadastrar receitas e verbetes.
        </p>
        <Link className="editorial-button" to="/conta">
          Minha conta
        </Link>
      </main>
    );
  }
  return <Workspace key={auth.user.id} userId={auth.user.id} editor={canEdit(auth.roles)} />;
}
function Workspace({ userId, editor }: { userId: string; editor: boolean }) {
  const [rows, setRows] = useState<Array<CulinaryEntry>>([]),
    [selected, setSelected] = useState<CulinaryEntry | null>(null);
  const [kind, setKind] = useState<"recipe" | "term">("recipe"),
    [title, setTitle] = useState(""),
    [slug, setSlug] = useState("");
  const [status, setStatus] = useState<CulinaryEntry["status"]>("draft"),
    [date, setDate] = useState("");
  const [cover, setCover] = useState<CulinaryEntry["cover_key"]>("paoDeQueijo"),
    [seoTitle, setSeoTitle] = useState(""),
    [seoDescription, setSeoDescription] = useState("");
  const [recipe, setRecipe] = useState(recipeInitial),
    [term, setTerm] = useState(termInitial),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false);
  const load = useCallback(async () => {
    const all: Array<CulinaryEntry> = [];
    for (let page = 0; page < 50; page++) {
      const result = await getSupabase()
        .from("culinary_entries")
        .select("*")
        .order("id")
        .range(page * 200, page * 200 + 199);
      if (result.error) {
        throw result.error;
      }
      const values = z.array(entrySchema).parse(result.data);
      all.push(...values);
      if (values.length < 200) {
        setRows(all);
        setLoaded(true);
        return;
      }
    }
    throw new Error("Muitos registros. Refine a consulta antes de continuar.");
  }, []);
  useEffect(() => {
    void load().catch(() => {
      setMessage("Não foi possível carregar os registros. Recarregue a página antes de editar.");
    });
  }, [load]);
  function open(row: CulinaryEntry | null, nextKind = kind) {
    setSelected(row);
    setKind(row?.kind ?? nextKind);
    setTitle(row?.title ?? "");
    setSlug(row?.slug ?? "");
    setStatus(row?.status ?? "draft");
    setDate(
      row?.published_at
        ? new Date(
            new Date(row.published_at).getTime() -
              new Date(row.published_at).getTimezoneOffset() * 60_000,
          )
            .toISOString()
            .slice(0, 16)
        : "",
    );
    setCover(row?.cover_key ?? "paoDeQueijo");
    setSeoTitle(row?.seo_title ?? "");
    setSeoDescription(row?.seo_description ?? "");
    setRecipe(row?.kind === "recipe" ? recipePayloadSchema.parse(row.payload) : recipeInitial);
    setTerm(row?.kind === "term" ? termPayloadSchema.parse(row.payload) : termInitial);
    setMessage("");
  }
  function rf<K extends keyof RecipeForm>(key: K, value: RecipeForm[K]) {
    setRecipe((old) => ({ ...old, [key]: value }));
  }
  function tf<K extends keyof TermForm>(key: K, value: TermForm[K]) {
    setTerm((old) => ({ ...old, [key]: value }));
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const payload =
        kind === "recipe"
          ? recipePayloadSchema.parse({
              ...recipe,
              notes: cleanLines(recipe.notes),
              equipment: cleanLines(recipe.equipment),
              allergens: cleanLines(recipe.allergens),
              references: cleanLines(recipe.references),
              tags: cleanLines(recipe.tags),
            })
          : termPayloadSchema.parse({
              ...term,
              definition: cleanLines(term.definition),
              references: cleanLines(term.references),
            });
      if (status === "published" && !date) {
        throw new Error("Defina a data e hora da publicação.");
      }
      const value = {
        kind,
        title: title.trim(),
        slug: slug.trim(),
        status,
        published_at: date ? new Date(date).toISOString() : null,
        cover_key: cover,
        seo_title: seoTitle,
        seo_description: seoDescription,
        payload,
      };
      entrySchema.parse({
        ...value,
        id: selected?.id ?? crypto.randomUUID(),
        owner_id: selected?.owner_id ?? userId,
        revision: selected?.revision ?? 1,
      });
      const result = selected
        ? await getSupabase()
            .from("culinary_entries")
            .update(value)
            .eq("id", selected.id)
            .eq("revision", selected.revision)
            .select("*")
            .single()
        : await getSupabase()
            .from("culinary_entries")
            .insert({ ...value, owner_id: userId })
            .select("*")
            .single();
      if (result.error) {
        throw new Error(
          "Não foi possível salvar. O registro pode ter sido alterado em outra aba, a URL já pode existir ou sua função pode não autorizar esta ação. Recarregue o registro antes de tentar novamente.",
        );
      }
      setSelected(entrySchema.parse(result.data));
      await load();
      setMessage(
        status === "published"
          ? "Conteúdo salvo. Ficará público na data definida; recarregue as páginas para conferir."
          : "Conteúdo salvo no painel. Rascunhos e revisões não são públicos.",
      );
    } catch (error) {
      setMessage(
        error instanceof z.ZodError
          ? error.issues.map((i) => i.path.join(".") + ": " + i.message).join(" · ")
          : error instanceof Error
            ? error.message
            : "Não foi possível salvar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editorial-wrap section-space">
      <Link to="/admin" className="text-link">
        Voltar ao painel editorial
      </Link>
      <h1 className="mt-6 text-5xl text-forest">Receitas e dicionário</h1>
      <p className="mt-5 max-w-3xl">
        Cadastre conteúdo real. Autores enviam para revisão; editores publicam, agendam ou retiram
        do ar. Capas usam as imagens locais autorizadas; upload de novas fotografias será uma etapa
        separada.
      </p>
      <p role="status" className="my-6">
        {message}
      </p>
      <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
        <aside>
          <div className="flex gap-4">
            <button
              type="button"
              disabled={busy}
              className="text-link"
              onClick={() => {
                open(null, "recipe");
              }}
            >
              Nova receita
            </button>
            <button
              type="button"
              disabled={busy}
              className="text-link"
              onClick={() => {
                open(null, "term");
              }}
            >
              Novo verbete
            </button>
          </div>
          <h2 className="mt-7 text-2xl">Registros</h2>
          {loaded ? (
            !rows.length ? (
              <p className="mt-4">Nenhum conteúdo cadastrado.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {rows.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      disabled={busy}
                      className="py-4 text-left"
                      aria-pressed={selected?.id === row.id}
                      onClick={() => {
                        try {
                          open(row);
                        } catch {
                          setMessage("Registro inválido. Procure a administração.");
                        }
                      }}
                    >
                      <span className="block font-serif text-xl">{row.title}</span>
                      <span className="text-xs">
                        {row.kind === "recipe" ? "Receita" : "Verbete"} ·{" "}
                        {
                          {
                            draft: "Rascunho",
                            review: "Em revisão",
                            published: "Publicado / agendado",
                            changes_requested: "Alterações solicitadas",
                          }[row.status]
                        }
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <p className="mt-4">Carregando registros…</p>
          )}
        </aside>
        <form className="space-y-6" onSubmit={save}>
          <h2 className="text-3xl">
            {selected ? "Editar" : "Cadastrar"} {kind === "recipe" ? "receita" : "verbete"}
          </h2>
          <TextField label="Título" value={title} change={setTitle} required />
          <label className="block">
            Endereço da publicação
            <input
              className="form-input"
              value={slug}
              required
              readOnly={!!selected}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={160}
              onChange={(e) => {
                setSlug(e.target.value);
              }}
            />
            <span className="text-xs text-muted-foreground">
              Palavras separadas por hífen, sem acentos. Após salvar, o endereço fica fixo para
              preservar links e favoritos.
            </span>
          </label>
          {kind === "recipe" ? (
            <>
              <TextField
                label="Apresentação e contexto"
                value={recipe.dek}
                change={(v) => {
                  rf("dek", v);
                }}
                max={1000}
                required
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  label="Autor da receita"
                  value={recipe.author}
                  change={(v) => {
                    rf("author", v);
                  }}
                  max={120}
                  required
                />
                <TextField
                  label="Origem gastronômica"
                  value={recipe.origin}
                  change={(v) => {
                    rf("origin", v);
                  }}
                  max={120}
                  required
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {(
                  [
                    ["baseServings", "Rendimento (porções)", 1, 24],
                    ["prepMinutes", "Preparo (minutos)", 0, 10_080],
                    ["cookMinutes", "Cocção (minutos)", 0, 10_080],
                    ["restMinutes", "Descanso (minutos)", 0, 10_080],
                  ] as const
                ).map(([key, label, min, max]) => (
                  <label key={key}>
                    {label}
                    <input
                      className="form-input"
                      type="number"
                      required
                      min={min}
                      max={max}
                      value={recipe[key]}
                      onChange={(e) => {
                        rf(key, Number(e.target.value));
                      }}
                    />
                  </label>
                ))}
              </div>
              <label className="block">
                Dificuldade
                <select
                  className="form-input"
                  value={recipe.difficulty}
                  onChange={(e) => {
                    rf("difficulty", z.enum(["Fácil", "Média", "Avançada"]).parse(e.target.value));
                  }}
                >
                  {["Fácil", "Média", "Avançada"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                Fotografia de capa
                <select
                  className="form-input"
                  value={cover}
                  onChange={(e) => {
                    setCover(entrySchema.shape.cover_key.parse(e.target.value));
                  }}
                >
                  {Object.entries(images).map(([key, image]) => (
                    <option key={key} value={key}>
                      {image.alt}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className="space-y-5 border border-border p-5">
                <legend className="px-2 text-2xl font-serif">Ingredientes</legend>
                {recipe.ingredients.map((ingredient, index) => (
                  <div key={ingredient.id} className="space-y-3 border-b border-border pb-5">
                    <TextField
                      label={"Ingrediente " + (index + 1)}
                      value={ingredient.name}
                      change={(v) => {
                        rf(
                          "ingredients",
                          recipe.ingredients.map((i, n) => (n === index ? { ...i, name: v } : i)),
                        );
                      }}
                      required
                      max={200}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label>
                        Quantidade
                        <input
                          className="form-input"
                          type="number"
                          min={0}
                          max={1_000_000}
                          step="any"
                          disabled={ingredient.quantity === null}
                          value={ingredient.quantity ?? ""}
                          onChange={(e) => {
                            rf(
                              "ingredients",
                              recipe.ingredients.map((i, n) =>
                                n === index ? { ...i, quantity: Number(e.target.value) } : i,
                              ),
                            );
                          }}
                        />
                      </label>
                      <label>
                        Unidade
                        <select
                          className="form-input"
                          value={ingredient.unit}
                          onChange={(e) => {
                            rf(
                              "ingredients",
                              recipe.ingredients.map((i, n) =>
                                n === index
                                  ? { ...i, unit: z.enum(units).parse(e.target.value) }
                                  : i,
                              ),
                            );
                          }}
                        >
                          {units.map((unit) => (
                            <option key={unit}>{unit}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className="flex gap-3">
                      <input
                        type="checkbox"
                        checked={ingredient.quantity === null}
                        onChange={(e) => {
                          rf(
                            "ingredients",
                            recipe.ingredients.map((i, n) =>
                              n === index ? { ...i, quantity: e.target.checked ? null : 1 } : i,
                            ),
                          );
                        }}
                      />
                      A gosto / quantidade definida durante o preparo
                    </label>
                    <label className="flex gap-3">
                      <input
                        type="checkbox"
                        checked={ingredient.scalable}
                        disabled={ingredient.quantity === null}
                        onChange={(e) => {
                          rf(
                            "ingredients",
                            recipe.ingredients.map((i, n) =>
                              n === index ? { ...i, scalable: e.target.checked } : i,
                            ),
                          );
                        }}
                      />
                      Ajustar esta quantidade ao mudar as porções
                    </label>
                    <TextField
                      label="Preparação ou grupo (opcional)"
                      value={ingredient.group}
                      change={(v) => {
                        rf(
                          "ingredients",
                          recipe.ingredients.map((i, n) => (n === index ? { ...i, group: v } : i)),
                        );
                      }}
                      max={120}
                    />
                    <TextField
                      label="Observação ou regra especial"
                      value={ingredient.note}
                      change={(v) => {
                        rf(
                          "ingredients",
                          recipe.ingredients.map((i, n) => (n === index ? { ...i, note: v } : i)),
                        );
                      }}
                      max={500}
                    />
                    <button
                      type="button"
                      className="text-link"
                      disabled={recipe.ingredients.length === 1}
                      onClick={() => {
                        rf(
                          "ingredients",
                          recipe.ingredients.filter((_, n) => n !== index),
                        );
                      }}
                    >
                      Remover ingrediente
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="editorial-button"
                  disabled={recipe.ingredients.length >= 100}
                  onClick={() => {
                    rf("ingredients", [
                      ...recipe.ingredients,
                      {
                        id: crypto.randomUUID(),
                        name: "",
                        quantity: 1,
                        unit: "g",
                        group: "",
                        note: "",
                        scalable: true,
                      },
                    ]);
                  }}
                >
                  Adicionar ingrediente
                </button>
              </fieldset>
              <fieldset className="space-y-5 border border-border p-5">
                <legend className="px-2 text-2xl font-serif">Etapas de preparo</legend>
                {recipe.steps.map((step, index) => (
                  <div key={step.id}>
                    <label className="block">
                      Etapa {index + 1}
                      <textarea
                        className="form-input"
                        value={step.text}
                        required
                        maxLength={5000}
                        onChange={(e) => {
                          rf(
                            "steps",
                            recipe.steps.map((s, n) =>
                              n === index ? { ...s, text: e.target.value } : s,
                            ),
                          );
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="text-link mt-3"
                      disabled={index === 0}
                      onClick={() => {
                        const next = [...recipe.steps];
                        [next[index - 1], next[index]] = [next[index]!, next[index - 1]!];
                        rf("steps", next);
                      }}
                    >
                      Mover para cima
                    </button>
                    <button
                      type="button"
                      className="text-link ml-5"
                      disabled={recipe.steps.length === 1}
                      onClick={() => {
                        rf(
                          "steps",
                          recipe.steps.filter((_, n) => n !== index),
                        );
                      }}
                    >
                      Remover etapa
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="editorial-button"
                  disabled={recipe.steps.length >= 100}
                  onClick={() => {
                    rf("steps", [...recipe.steps, { id: crypto.randomUUID(), text: "" }]);
                  }}
                >
                  Adicionar etapa
                </button>
              </fieldset>
              <LinesField
                label="Equipamentos necessários"
                value={recipe.equipment}
                change={(v) => {
                  rf("equipment", v);
                }}
              />
              <LinesField
                label="Alergênicos informados pelo autor"
                value={recipe.allergens}
                change={(v) => {
                  rf("allergens", v);
                }}
              />
              <LinesField
                label="Notas, ciência, substituições e conservação"
                value={recipe.notes}
                change={(v) => {
                  rf("notes", v);
                }}
              />
              <LinesField
                label="Referências e fontes"
                value={recipe.references}
                change={(v) => {
                  rf("references", v);
                }}
              />
              <LinesField
                label="Tags"
                value={recipe.tags}
                change={(v) => {
                  rf("tags", v);
                }}
              />
            </>
          ) : (
            <>
              <label className="block">
                Categoria
                <select
                  className="form-input"
                  value={term.category}
                  onChange={(e) => {
                    tf("category", termPayloadSchema.shape.category.parse(e.target.value));
                  }}
                >
                  {["Técnica", "Ingrediente", "Utensílio", "Preparo", "Ciência"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <TextField
                label="Definição resumida"
                value={term.short}
                change={(v) => {
                  tf("short", v);
                }}
                required
                max={1000}
              />
              <LinesField
                label="Explicação aprofundada (um parágrafo por linha)"
                value={term.definition}
                change={(v) => {
                  tf("definition", v);
                }}
              />
              <TextField
                label="Etimologia (quando conhecida)"
                value={term.etymology}
                change={(v) => {
                  tf("etymology", v);
                }}
                max={2000}
              />
              <LinesField
                label="Referências e fontes"
                value={term.references}
                change={(v) => {
                  tf("references", v);
                }}
              />
              <fieldset className="space-y-3">
                <legend className="font-serif text-xl">Termos relacionados</legend>
                {rows
                  .filter((r) => r.kind === "term" && r.id !== selected?.id)
                  .map((row) => (
                    <label key={row.id} className="flex gap-3">
                      <input
                        type="checkbox"
                        checked={term.related.includes(row.slug)}
                        onChange={(e) => {
                          tf(
                            "related",
                            e.target.checked
                              ? [...term.related, row.slug]
                              : term.related.filter((s) => s !== row.slug),
                          );
                        }}
                      />
                      {row.title}
                    </label>
                  ))}
                <p className="text-sm text-muted-foreground">
                  A página pública mostra apenas relações com verbetes publicados.
                </p>
              </fieldset>
            </>
          )}
          <details className="border-t border-border pt-5">
            <summary className="cursor-pointer font-serif text-2xl">SEO da publicação</summary>
            <div className="mt-5 space-y-4">
              <TextField label="Título para buscadores" value={seoTitle} change={setSeoTitle} />
              <TextField
                label="Descrição para buscadores"
                value={seoDescription}
                change={setSeoDescription}
                max={500}
              />
            </div>
          </details>
          <label className="block">
            Situação editorial
            <select
              className="form-input"
              value={status}
              onChange={(e) => {
                setStatus(entrySchema.shape.status.parse(e.target.value));
              }}
            >
              <option value="draft">Rascunho / retirar do ar</option>
              <option value="review">Enviar para revisão</option>
              <option value="changes_requested" disabled={!editor}>
                Solicitar alterações
              </option>
              <option value="published" disabled={!editor}>
                Publicar / agendar
              </option>
            </select>
          </label>
          {editor && (
            <label className="block">
              Data e hora da publicação (seu horário local)
              <input
                className="form-input"
                type="datetime-local"
                value={date}
                required={status === "published"}
                onChange={(e) => {
                  setDate(e.target.value);
                }}
              />
            </label>
          )}
          <button
            className="editorial-button"
            disabled={busy || !loaded || (!editor && selected?.status === "published")}
          >
            {busy ? "Salvando…" : "Salvar conteúdo"}
          </button>
          {selected?.status === "published" &&
            !!selected.published_at &&
            Date.parse(selected.published_at) <= Date.now() &&
            (selected.kind === "recipe" ? (
              <Link
                className="text-link ml-5"
                to="/receitas/$slug"
                params={{ slug: selected.slug }}
              >
                Abrir página pública
              </Link>
            ) : (
              <Link
                className="text-link ml-5"
                to="/dicionario/$slug"
                params={{ slug: selected.slug }}
              >
                Abrir página pública
              </Link>
            ))}
        </form>
      </div>
    </main>
  );
}
