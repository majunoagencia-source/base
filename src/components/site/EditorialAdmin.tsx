import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { useAuth, canEdit, canWrite } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { articleInputSchema, articleRowSchema } from "@/lib/editorial";
import type { ArticleInput, ArticleRow } from "@/lib/editorial";
import { FileText, Search, Send, Layers3, Sparkles, Plus, PenLine } from "lucide-react";
import { normalize as normalizeSearch } from "@/lib/search";
import { images } from "@/content/images";

const initial: ArticleInput = {
  title: "",
  slug: "",
  dek: "",
  section: "historia",
  kicker: "Revista",
  author_name: "Redação BASE",
  status: "draft",
  access_level: "public",
  body: [{ type: "p", text: "" }],
  tags: [],
  cover_key: "capa",
  reading_minutes: 5,
  seo_title: "",
  seo_description: "",
  editorial_note: "",
  published_at: null,
};
const statusLabels: Record<ArticleInput["status"], string> = {
  draft: "Rascunho",
  review: "Em revisão",
  approved: "Aprovado",
  published: "Publicado / agendado",
  changes_requested: "Alterações solicitadas",
};

export function EditorialAdmin() {
  const auth = useAuth();
  if (auth.loading) {
    return (
      <main className="editorial-wrap section-space" aria-busy="true">
        Verificando acesso editorial…
      </main>
    );
  }
  if (!auth.user) {
    return (
      <main className="editorial-wrap section-space">
        <h1 className="text-4xl">Painel editorial</h1>
        <p className="my-5">Entre com uma conta autorizada.</p>
        <Link to="/conta" className="editorial-button">
          Entrar na conta
        </Link>
      </main>
    );
  }
  if (!canWrite(auth.roles)) {
    return (
      <main className="editorial-wrap section-space">
        <h1 className="text-4xl">Acesso restrito</h1>
        <p className="mt-5">
          Sua conta não possui função editorial. Essa permissão é atribuída pela administração,
          nunca pelo próprio membro.
        </p>
        {auth.error && <p role="alert">{auth.error}</p>}
        <Link to="/conta" className="text-link mt-6 inline-block">
          Voltar à conta
        </Link>
      </main>
    );
  }
  return <AdminWorkspace key={auth.user.id} userId={auth.user.id} editor={canEdit(auth.roles)} />;
}

function AdminWorkspace({ userId, editor }: { userId: string; editor: boolean }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [rows, setRows] = useState<Array<ArticleRow>>([]);
  const [form, setForm] = useState<ArticleInput>(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [slotArticle, setSlotArticle] = useState("");
  const [position, setPosition] = useState(1);
  const [slots, setSlots] = useState<Array<{ id: string; article_id: string; position: number }>>(
    [],
  );
  const load = useCallback(async () => {
    const client = getSupabase();
    const result = await client
      .from("articles")
      .select("*")
      .order("updated_at", { ascending: false });
    if (result.error) {
      throw new Error("Não foi possível carregar as publicações.");
    }
    const reviews = await client.from("article_reviews").select("article_id,note");
    if (reviews.error) {
      throw new Error("Não foi possível carregar as notas da revisão.");
    }
    const notes = z.array(z.object({ article_id: z.uuid(), note: z.string() })).parse(reviews.data);
    const data = z
      .array(articleRowSchema)
      .parse(result.data)
      .map((row) => ({
        ...row,
        editorial_note: notes.find((note) => note.article_id === row.id)?.note ?? "",
      }));
    setRows(editor ? data : data.filter((r) => r.author_id === userId));
    if (editor) {
      const resultSlots = await client
        .from("homepage_slots")
        .select("id,article_id,position")
        .order("position");
      if (resultSlots.error) {
        throw new Error("Não foi possível carregar os destaques.");
      }
      setSlots(
        z
          .array(z.object({ id: z.uuid(), article_id: z.uuid(), position: z.number() }))
          .parse(resultSlots.data),
      );
    }
  }, [userId, editor]);
  useEffect(() => {
    void load()
      .catch((error) => {
        setLoadFailed(true);
        setMessage(error instanceof Error ? error.message : "Erro ao carregar.");
      })
      .finally(() => {
        setLoaded(true);
      });
  }, [load]);
  function field<K extends keyof ArticleInput>(key: K, value: ArticleInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const valid = articleInputSchema.safeParse(form);
      if (!valid.success) {
        throw new Error(
          valid.error.issues
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .slice(0, 3)
            .join(" · "),
        );
      }
      const client = getSupabase();
      const { editorial_note, ...payload } = valid.data;
      const result = await client.rpc("save_editorial_article", {
        p_id: selected,
        p_payload: payload,
        p_note: editor ? editorial_note : null,
      });
      if (result.error) {
        throw new Error(
          result.error.code === "23505"
            ? "Este slug já existe. Escolha outro."
            : "Não foi possível salvar. Confira suas permissões e o estado editorial.",
        );
      }
      const saved = articleRowSchema.parse(result.data);
      setSelected(saved.id);
      setForm({ ...saved, editorial_note });
      await load();
      setMessage(
        saved.status === "published"
          ? "Publicação salva. Ela será pública na data definida; conteúdos premium permanecem restritos."
          : "Conteúdo salvo no banco.",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  async function saveSlot(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { error } = await getSupabase()
        .from("homepage_slots")
        .upsert({ article_id: slotArticle, position, active: true }, { onConflict: "position" });
      if (error) {
        throw new Error(
          "Não foi possível salvar o destaque. Use uma posição livre ou remova o destaque anterior deste artigo.",
        );
      }
      await load();
      setMessage("Ordem da homepage atualizada.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro ao salvar destaque.");
    } finally {
      setBusy(false);
    }
  }
  const visibleRows = rows.filter(
    (row) =>
      (filter === "all" || row.status === filter) &&
      normalizeSearch(row.title).includes(normalizeSearch(query)),
  );
  return (
    <main className="editorial-wrap section-space">
      <header className="admin-welcome">
        <div>
          <p className="admin-eyebrow">
            <span /> SUA REDAÇÃO DIGITAL
          </p>
          <h1>Boas histórias começam aqui.</h1>
          <p>Organize ideias, acompanhe a revisão e publique o conhecimento da BASE.</p>
        </div>
        <div className="admin-welcome-seal" aria-hidden="true">
          <PenLine size={34} strokeWidth={1} />
          <span>
            FEITO PARA
            <br />
            QUEM ENSINA.
          </span>
        </div>
      </header>
      <div className="admin-metrics" aria-label="Resumo das publicações acessíveis">
        {[
          {
            label: "Publicações",
            value: rows.length,
            icon: FileText,
            note: "No seu acervo editorial",
          },
          {
            label: "Em revisão",
            value: rows.filter((row) => row.status === "review").length,
            icon: Send,
            note: "Aguardando uma nova leitura",
          },
          {
            label: "Publicados / agendados",
            value: rows.filter((row) => row.status === "published").length,
            icon: Layers3,
            note: "Conforme o status editorial",
          },
          {
            label: editor ? "Destaques" : "Rascunhos",
            value: editor ? slots.length : rows.filter((row) => row.status === "draft").length,
            icon: Sparkles,
            note: editor ? "Seleções para a homepage" : "Ideias em desenvolvimento",
          },
        ].map(({ label, value, icon: Icon, note }) => (
          <div className="admin-metric" key={label}>
            <div>
              <span>{label}</span>
              <Icon size={19} strokeWidth={1.6} />
            </div>
            <strong>{loaded && !loadFailed ? value : "—"}</strong>
            <small>{note}</small>
          </div>
        ))}
      </div>
      <div className="admin-section-heading">
        <div>
          <h2>Acervo editorial</h2>
          <p>
            {editor
              ? "Da primeira ideia à publicação."
              : "Escreva e envie seus textos para revisão."}
          </p>
        </div>
        <Link to="/editor-culinario" className="admin-secondary-link">
          Receitas e dicionário <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <p role="status" className="admin-feedback">
        {message}
      </p>
      <div className="admin-editor-grid">
        <aside className="admin-document-list">
          <button
            className="editorial-button admin-new-document"
            type="button"
            onClick={() => {
              setSelected(null);
              setForm(initial);
              setMessage("");
            }}
          >
            <Plus size={17} /> Novo artigo
          </button>
          <h2 className="admin-list-heading">Suas publicações</h2>
          <label className="admin-search">
            <Search size={17} />
            <input
              aria-label="Buscar publicações"
              placeholder="Buscar no acervo…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="admin-list-filters" aria-label="Filtrar publicações">
            {[
              ["all", "Todas"],
              ["draft", "Rascunhos"],
              ["review", "Revisão"],
              ["published", "Publicadas"],
            ].map(([value = "", label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          {loadFailed ? (
            <p role="alert" className="mt-4 text-sm">
              Acervo indisponível. Recarregue para tentar novamente.
            </p>
          ) : loaded ? (
            !rows.length ? (
              <p className="mt-4 text-sm">Nenhuma publicação disponível.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {visibleRows.length === 0 && (
                  <li className="admin-search-empty">Nenhum resultado para esta busca e filtro.</li>
                )}
                {visibleRows.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      aria-pressed={selected === row.id}
                      className="admin-document-button"
                      onClick={() => {
                        setSelected(row.id);
                        setForm(row);
                        setMessage("");
                      }}
                    >
                      <span className="block font-serif text-xl">{row.title}</span>
                      <span className="admin-status-badge" data-status={row.status}>
                        {statusLabels[row.status]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <p aria-busy="true">Carregando…</p>
          )}
        </aside>
        <section className="admin-editing-panel">
          <h2 className="text-3xl text-forest">{selected ? "Editar publicação" : "Novo artigo"}</h2>
          <form className="mt-6 space-y-5" onSubmit={save}>
            <label className="block">
              Título
              <input
                required
                className="form-input"
                minLength={3}
                maxLength={240}
                value={form.title}
                onChange={(e) => {
                  field("title", e.target.value);
                }}
              />
            </label>
            <label className="block">
              Slug
              <input
                required
                className="form-input"
                maxLength={160}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="historia-da-cozinha"
                value={form.slug}
                onChange={(e) => {
                  field("slug", e.target.value);
                }}
              />
            </label>
            <label className="block">
              Subtítulo
              <textarea
                className="form-input"
                maxLength={1000}
                value={form.dek}
                onChange={(e) => {
                  field("dek", e.target.value);
                }}
              />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label>
                Categoria
                <select
                  className="form-input"
                  value={form.section}
                  onChange={(e) => {
                    field("section", articleInputSchema.shape.section.parse(e.target.value));
                  }}
                >
                  {[
                    ["historia", "História"],
                    ["tecnicas", "Técnicas"],
                    ["ciencia", "Ciência"],
                    ["conversas-a-mesa", "Conversas à Mesa"],
                    ["colunas", "Colunas"],
                  ].map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Chamada editorial
                <input
                  className="form-input"
                  maxLength={100}
                  value={form.kicker}
                  onChange={(e) => {
                    field("kicker", e.target.value);
                  }}
                />
              </label>
            </div>
            <label className="block">
              Assinatura pública do autor
              <input
                required
                className="form-input"
                maxLength={120}
                value={form.author_name}
                onChange={(e) => {
                  field("author_name", e.target.value);
                }}
              />
            </label>
            <label className="block">
              Imagem de capa autorizada
              <select
                className="form-input"
                value={form.cover_key}
                onChange={(e) => {
                  field("cover_key", articleInputSchema.shape.cover_key.parse(e.target.value));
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
              <legend className="px-2 font-serif text-2xl">Editor de conteúdo</legend>
              <p className="text-sm text-muted-foreground">
                Blocos seguros de texto, título e citação. HTML e scripts não são interpretados.
              </p>
              {form.body.map((block, index) => (
                <div key={index} className="space-y-3 border-t border-border pt-4">
                  <label className="block">
                    Tipo do bloco {index + 1}
                    <select
                      className="form-input"
                      value={block.type}
                      onChange={(e) => {
                        const type = z.enum(["p", "h2", "quote"]).parse(e.target.value);
                        field(
                          "body",
                          form.body.map((b, n) => (n === index ? { type, text: b.text } : b)),
                        );
                      }}
                    >
                      <option value="p">Parágrafo</option>
                      <option value="h2">Título de seção</option>
                      <option value="quote">Citação</option>
                    </select>
                  </label>
                  <label className="block">
                    Texto do bloco {index + 1}
                    <textarea
                      required
                      className="form-input min-h-32"
                      value={block.text}
                      onChange={(e) => {
                        field(
                          "body",
                          form.body.map((b, n) =>
                            n === index ? { ...b, text: e.target.value } : b,
                          ),
                        );
                      }}
                    />
                  </label>
                  <div className="flex flex-wrap gap-4">
                    <button
                      type="button"
                      className="text-link"
                      disabled={index === 0}
                      onClick={() => {
                        const blocks = [...form.body];
                        const previous = blocks[index - 1];
                        const current = blocks[index];
                        if (previous && current) {
                          blocks[index - 1] = current;
                          blocks[index] = previous;
                          field("body", blocks);
                        }
                      }}
                    >
                      Mover para cima
                    </button>
                    <button
                      type="button"
                      className="text-link"
                      disabled={form.body.length === 1}
                      onClick={() => {
                        field(
                          "body",
                          form.body.filter((_, n) => n !== index),
                        );
                      }}
                    >
                      Remover bloco
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="text-link"
                disabled={form.body.length >= 200}
                onClick={() => {
                  field("body", [...form.body, { type: "p", text: "" }]);
                }}
              >
                Adicionar bloco
              </button>
            </fieldset>
            <label className="block">
              Tags separadas por vírgula
              <input
                className="form-input"
                value={form.tags.join(",")}
                onChange={(e) => {
                  field("tags", e.target.value.split(","));
                }}
              />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label>
                Tempo de leitura (min)
                <input
                  className="form-input"
                  required
                  type="number"
                  min={1}
                  max={180}
                  value={form.reading_minutes}
                  onChange={(e) => {
                    field("reading_minutes", Number(e.target.value));
                  }}
                />
              </label>
              <label>
                Estado editorial
                <select
                  className="form-input"
                  value={form.status}
                  onChange={(e) => {
                    field("status", articleInputSchema.shape.status.parse(e.target.value));
                  }}
                >
                  {Object.entries(statusLabels)
                    .filter(([key]) => editor || key === "draft" || key === "review")
                    .map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            {editor && (
              <label className="block">
                Data de publicação (horário local)
                <input
                  className="form-input"
                  type="datetime-local"
                  value={
                    form.published_at
                      ? new Date(
                          new Date(form.published_at).getTime() -
                            new Date(form.published_at).getTimezoneOffset() * 60_000,
                        )
                          .toISOString()
                          .slice(0, 16)
                      : ""
                  }
                  onChange={(e) => {
                    field(
                      "published_at",
                      e.target.value ? new Date(e.target.value).toISOString() : null,
                    );
                  }}
                />
              </label>
            )}
            <label className="block">
              Nota interna da revisão
              <textarea
                className="form-input"
                maxLength={2000}
                readOnly={!editor}
                value={form.editorial_note}
                onChange={(e) => {
                  field("editorial_note", e.target.value);
                }}
              />
            </label>
            <fieldset className="space-y-4 border border-border p-5">
              <legend className="px-2 font-serif text-2xl">SEO</legend>
              <label className="block">
                Título para busca
                <input
                  className="form-input"
                  maxLength={240}
                  value={form.seo_title}
                  onChange={(e) => {
                    field("seo_title", e.target.value);
                  }}
                />
              </label>
              <label className="block">
                Descrição para busca
                <textarea
                  className="form-input"
                  maxLength={500}
                  value={form.seo_description}
                  onChange={(e) => {
                    field("seo_description", e.target.value);
                  }}
                />
              </label>
            </fieldset>
            <button disabled={busy} className="editorial-button">
              {busy ? "Salvando…" : "Salvar conteúdo"}
            </button>
            {selected && form.status === "published" && (
              <Link className="text-link ml-6" to="/artigos/$slug" params={{ slug: form.slug }}>
                Abrir página pública
              </Link>
            )}
          </form>
          <div className="mt-10 border-t border-border pt-6">
            <h3 className="text-2xl">Prévia do texto</h3>
            <div className="mt-4 space-y-4">
              {form.body.map((b, i) =>
                b.type === "h2" ? (
                  <h4 key={i} className="text-2xl">
                    {b.text}
                  </h4>
                ) : b.type === "quote" ? (
                  <blockquote
                    key={i}
                    className="border-l border-gold pl-4 font-serif text-2xl italic"
                  >
                    {b.text}
                  </blockquote>
                ) : (
                  <p key={i} className="whitespace-pre-wrap leading-relaxed">
                    {b.text}
                  </p>
                ),
              )}
            </div>
          </div>
        </section>
      </div>
      {editor && (
        <section className="admin-homepage-settings">
          <h2 className="text-3xl">Destaques da homepage</h2>
          <p className="mt-3 text-sm">
            A posição 1 ocupa a capa. Só artigos públicos, publicados e dentro da data ficam
            visíveis.
          </p>
          <form className="mt-5 flex flex-wrap items-end gap-4" onSubmit={saveSlot}>
            <label className="grow">
              Publicação
              <select
                required
                className="form-input"
                value={slotArticle}
                onChange={(e) => {
                  setSlotArticle(e.target.value);
                }}
              >
                <option value="">Selecione</option>
                {rows
                  .filter((r) => r.status === "published" && r.access_level === "public")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Posição
              <input
                type="number"
                min={1}
                max={50}
                required
                className="form-input"
                value={position}
                onChange={(e) => {
                  setPosition(Number(e.target.value));
                }}
              />
            </label>
            <button className="editorial-button" disabled={busy}>
              Salvar destaque
            </button>
          </form>
          <ul className="mt-5 divide-y divide-border">
            {slots.map((slot) => (
              <li key={slot.id} className="flex flex-wrap justify-between gap-4 py-4">
                <span>
                  {slot.position}.{" "}
                  {rows.find((r) => r.id === slot.article_id)?.title ?? "Artigo indisponível"}
                </span>
                <button
                  className="text-link"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const { error } = await getSupabase()
                      .from("homepage_slots")
                      .delete()
                      .eq("id", slot.id);
                    if (error) {
                      setMessage("Não foi possível remover o destaque.");
                    } else {
                      await load();
                    }
                    setBusy(false);
                  }}
                >
                  Remover destaque
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
