import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { z } from "zod";
import { getSupabase } from "../lib/supabase";
import { articleSchema, sections, covers, statusLabels, type Article, type Block } from "../lib/editorial";
import "./base-admin.css";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Painel editorial | BASE" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: Admin,
});

type FormData = {
  id: string | null;
  title: string;
  slug: string;
  dek: string;
  section: string;
  kicker: string;
  author_name: string;
  status: string;
  access_level: string;
  cover_key: string;
  reading_minutes: number;
  tags: string;
  seo_title: string;
  seo_description: string;
  body: Block[];
  published_at: string | null;
};

function emptyForm(): FormData {
  return { id: null, title: "", slug: "", dek: "", section: "historia", kicker: "Revista", author_name: "", status: "draft", access_level: "public", cover_key: "capa", reading_minutes: 5, tags: "", seo_title: "", seo_description: "", body: [{ type: "p", text: "" }], published_at: null };
}

function editForm(article: Article): FormData {
  return { ...article, tags: article.tags.join(", ") };
}

function makeSlug(title: string): string {
  return title.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 160).replace(/-+$/, "");
}

function Admin(): ReactNode {
  const [identity, setIdentity] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [access, setAccess] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [register, setRegister] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [articles, setArticles] = useState<Article[]>([]);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    try {
      const client = getSupabase();
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        setIdentity(session?.user.id ?? null);
        setChecking(false);
      });
      return () => data.subscription.unsubscribe();
    } catch {
      setNotice("Não foi possível inicializar a conexão. Verifique a configuração do Supabase.");
      setChecking(false);
      return undefined;
    }
  }, []);

  useEffect(() => {
    let active = true;
    setAccess(false);
    setArticles([]);
    if (identity === null) {
      return () => { active = false; };
    }
    setChecking(true);
    async function authorize(): Promise<void> {
      try {
        const client = getSupabase();
        const verified = await client.auth.getUser();
        if (verified.error !== null || verified.data.user?.id !== identity) {
          if (active) { setNotice("Sessão inválida. Entre novamente."); }
          return;
        }
        const roles = await client.from("user_roles").select("role").eq("user_id", identity);
        if (roles.error !== null) {
          throw new Error("Não foi possível verificar as permissões.");
        }
        const parsed = z.array(z.object({ role: z.string() })).parse(roles.data);
        if (!parsed.some((r) => ["admin", "superadmin", "editor"].includes(r.role))) {
          return;
        }
        if (active) { setAccess(true); }
        const result = await client.from("articles").select("*").order("updated_at", { ascending: false });
        if (result.error !== null) {
          throw new Error("Não foi possível carregar as publicações.");
        }
        const list = z.array(articleSchema).parse(result.data);
        if (active) { setArticles(list); }
      } catch (error) {
        if (active) { setNotice(error instanceof Error ? error.message : "Falha ao consultar o painel."); }
      } finally {
        if (active) { setChecking(false); }
      }
    }
    void authorize();
    return () => { active = false; };
  }, [identity, refresh]);

  function field<K extends keyof FormData>(key: K, value: FormData[K]): void {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function login(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const client = getSupabase();
      const result = register ? await client.auth.signUp({ email, password }) : await client.auth.signInWithPassword({ email, password });
      if (result.error !== null) { throw new Error(result.error.message); }
      setPassword("");
      if (register) { setNotice("Conta solicitada. Confirme seu e-mail, se necessário. O acesso editorial exige autorização administrativa."); }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível autenticar.");
    } finally { setBusy(false); }
  }

  async function logout(): Promise<void> {
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error !== null) { throw new Error(error.message); }
      setForm(emptyForm());
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível sair.");
    }
  }

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!access || busy) { return; }
    setNotice("");
    setBusy(true);
    try {
      const payload = {
        ...form,
        slug: form.slug.trim(),
        title: form.title.trim(),
        author_name: form.author_name.trim(),
        tags: form.tags.split(",").map((tag) => tag.trim()).filter((tag) => tag.length > 0),
        body: form.body.map((block) => ({ ...block, text: block.text.trim() })).filter((block) => block.text.length > 0),
        published_at: form.status === "published" ? form.published_at ?? new Date().toISOString() : null,
      };
      if (payload.body.length === 0 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(payload.slug) || payload.tags.length > 20) {
        throw new Error("Preencha o conteúdo, use um endereço válido e no máximo 20 tags.");
      }
      const result = await getSupabase().rpc("save_editorial_article", { p_id: form.id, p_payload: payload, p_note: null });
      if (result.error !== null) { throw new Error(result.error.message); }
      const saved = articleSchema.parse(result.data);
      setForm(editForm(saved));
      setArticles((previous) => [saved, ...previous.filter((item) => item.id !== saved.id)]);
      setNotice(saved.status === "published" ? "Matéria salva e publicação registrada." : "Matéria salva no Supabase.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível salvar a matéria.");
    } finally { setBusy(false); }
  }

  const filtered = articles.filter((article) => (filter === "" || article.status === filter) && article.title.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR")));

  return (
    <div className="ba" lang="pt-BR">
      <header className="ba-header"><a href="/" className="ba-brand">BASE <small>PORTAL GASTRONÔMICO</small></a><span>Estúdio editorial</span>{identity !== null ? <button type="button" onClick={() => { void logout(); }}>Sair</button> : <a href="/">Voltar ao portal</a>}</header>
      <main className="ba-main">
        {notice.length > 0 ? <p className="ba-notice" role="status">{notice}</p> : null}
        {checking ? <p role="status">Verificando acesso...</p> : identity === null ? (
          <section className="ba-login"><p className="ba-eyebrow">ACESSO RESTRITO</p><h1>{register ? "Criar conta" : "Entrar no painel"}</h1><p>Use sua conta BASE. Somente editores e administradores autorizados podem publicar.</p><form onSubmit={(event) => { void login(event); }}><label>E-mail<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Senha<input required type="password" minLength={8} autoComplete={register ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} /></label><button type="submit" disabled={busy}>{busy ? "Conectando..." : register ? "Criar conta" : "Entrar"}</button></form><button className="ba-secondary" type="button" onClick={() => { setRegister(!register); setNotice(""); }}>{register ? "Já tenho uma conta" : "Criar uma conta BASE"}</button></section>
        ) : !access ? (
          <section className="ba-login"><h1>Acesso restrito</h1><p>Sua conta está autenticada, mas não possui permissão editorial. A autorização deve ser concedida pelo responsável do banco de dados; não é possível atribuir permissões à própria conta.</p><button type="button" onClick={() => setRefresh((value) => value + 1)}>Verificar acesso novamente</button></section>
        ) : (
          <>
            <div className="ba-title"><div><p className="ba-eyebrow">GESTÃO DE CONTEÚDO</p><h1>Redação BASE</h1></div><button type="button" onClick={() => { setForm(emptyForm()); setNotice(""); }}>+ Nova matéria</button></div>
            <div className="ba-stats"><div><span>Total de matérias</span><strong>{articles.length}</strong></div><div><span>Rascunhos</span><strong>{articles.filter((a) => a.status === "draft").length}</strong></div><div><span>Publicadas</span><strong>{articles.filter((a) => a.status === "published").length}</strong></div><div><span>Em revisão</span><strong>{articles.filter((a) => a.status === "review").length}</strong></div></div>
            <div className="ba-workspace">
              <aside className="ba-panel"><h2>Publicações</h2><label>Buscar<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Título da matéria" /></label><label>Situação<select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">Todas</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>{filtered.length === 0 ? <p>Nenhuma matéria encontrada.</p> : filtered.map((article) => <button className="ba-list-item" type="button" key={article.id} onClick={() => { setForm(editForm(article)); setNotice(""); }}><strong>{article.title}</strong><small>{statusLabels[article.status]} · {article.section}</small></button>)}</aside>
              <section className="ba-panel"><h2>{form.id === null ? "Nova matéria" : "Editar matéria"}</h2><form onSubmit={(event) => { void save(event); }}>
                <label>Título<input required minLength={3} maxLength={240} value={form.title} onChange={(event) => { field("title", event.target.value); if (form.id === null) { field("slug", makeSlug(event.target.value)); } }} /></label>
                <label>Endereço (slug)<input required maxLength={160} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={(event) => field("slug", event.target.value)} /></label>
                <label>Subtítulo<textarea maxLength={1000} rows={2} value={form.dek} onChange={(event) => field("dek", event.target.value)} /></label>
                <div className="ba-fields"><label>Seção<select value={form.section} onChange={(event) => field("section", event.target.value)}>{Object.entries(sections).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label><label>Chamada<input maxLength={100} value={form.kicker} onChange={(event) => field("kicker", event.target.value)} /></label><label>Autor<input required maxLength={120} value={form.author_name} onChange={(event) => field("author_name", event.target.value)} /></label><label>Tempo de leitura (min)<input type="number" min={1} max={180} required value={form.reading_minutes} onChange={(event) => field("reading_minutes", Number(event.target.value))} /></label></div>
                <label>Imagem de capa<select value={form.cover_key} onChange={(event) => field("cover_key", event.target.value)}>{Object.entries(covers).map(([key, cover]) => <option value={key} key={key}>{cover.label}</option>)}</select></label>
                <img className="ba-preview" src={covers[form.cover_key]?.url ?? "/base/cover.jpg"} alt="Prévia da imagem de capa" width={600} height={338} />
                <h3>Conteúdo da matéria</h3>
                {form.body.map((block, index) => <div className="ba-block" key={index}><div className="ba-block-top"><label>Tipo de bloco<select value={block.type} onChange={(event) => { const type = z.enum(["p", "h2", "quote"]).parse(event.target.value); field("body", form.body.map((item, i) => i === index ? { ...item, type } : item)); }}><option value="p">Parágrafo</option><option value="h2">Subtítulo</option><option value="quote">Citação</option></select></label><button className="ba-secondary" type="button" disabled={form.body.length <= 1} onClick={() => field("body", form.body.filter((_item, i) => i !== index))}>Remover</button></div><textarea aria-label={"Texto do bloco " + (index + 1)} rows={5} maxLength={block.type === "h2" ? 240 : block.type === "quote" ? 2000 : 10000} value={block.text} onChange={(event) => field("body", form.body.map((item, i) => i === index ? { ...item, text: event.target.value } : item))} /></div>)}
                <button type="button" className="ba-secondary" disabled={form.body.length >= 200} onClick={() => field("body", [...form.body, { type: "p", text: "" }])}>+ Adicionar bloco</button>
                <label>Tags separadas por vírgula<input value={form.tags} onChange={(event) => field("tags", event.target.value)} /></label>
                <details><summary>Configurações de SEO</summary><label>Título SEO<input maxLength={240} value={form.seo_title} onChange={(event) => field("seo_title", event.target.value)} /></label><label>Descrição SEO<textarea rows={3} maxLength={500} value={form.seo_description} onChange={(event) => field("seo_description", event.target.value)} /></label></details>
                <div className="ba-fields"><label>Situação<select value={form.status} onChange={(event) => field("status", event.target.value)}>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label>Acesso<select value={form.access_level} onChange={(event) => field("access_level", event.target.value)}><option value="public">Público</option><option value="premium">Premium (restrito)</option></select></label></div>
                <p className="ba-help">Ao selecionar Publicada, a matéria pública poderá aparecer no portal. Matérias premium permanecem restritas; o acesso por assinatura ainda precisa ser integrado.</p>
                <button type="submit" disabled={busy}>{busy ? "Salvando..." : form.status === "published" ? "Salvar e publicar" : "Salvar matéria"}</button>
              </form></section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
