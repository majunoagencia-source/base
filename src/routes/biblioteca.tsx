import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { librarySchema } from "@/lib/learning";
import { libraryCatalog } from "@/lib/learning";
import { getSupabase } from "@/lib/supabase/client";
import { publicEditorialClient } from "@/lib/editorial";
import { useAuth } from "@/lib/auth-context";
export const Route = createFileRoute("/biblioteca")({
  loader: libraryCatalog,
  head: () => ({
    meta: [
      { title: "Biblioteca BASE — Acervo gastronômico" },
      {
        name: "description",
        content:
          "Materiais gastronômicos próprios e autorizados, com autoria e direitos de distribuição identificados.",
      },
    ],
  }),
  errorComponent: () => (
    <main className="editorial-wrap section-space">
      <h1 className="text-4xl">Biblioteca BASE</h1>
      <p className="mt-5">Não foi possível consultar o acervo agora.</p>
    </main>
  ),
  component: LibraryPage,
});
function LibraryPage() {
  const catalog = Route.useLoaderData();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const filtered = catalog.filter((item) =>
    (item.title + " " + item.author)
      .toLocaleLowerCase("pt-BR")
      .includes(q.trim().toLocaleLowerCase("pt-BR")),
  );
  const [opened, setOpened] = useState<z.infer<typeof librarySchema> | null>(null);
  const [url, setUrl] = useState("");
  const [page, setPage] = useState(1);
  const [bookmark, setBookmark] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setOpened(null);
    setUrl("");
    setPage(1);
    setBookmark("");
  }, [user?.id]);
  async function open(item: z.infer<typeof librarySchema>) {
    setBusy(true);
    setMessage("");
    setOpened(null);
    setUrl("");
    setPage(1);
    setBookmark("");
    try {
      const client = user ? getSupabase() : publicEditorialClient();
      const signed = await client.storage
        .from("base-library")
        .createSignedUrl(item.storage_path, 120);
      if (signed.error || !signed.data) {
        throw new Error(
          "Material indisponível ou acesso não autorizado. Entre com uma conta que tenha permissão.",
        );
      }
      if (user) {
        const p = await client
          .from("reading_progress")
          .select("page,bookmark")
          .eq("user_id", user.id)
          .eq("item_id", item.id)
          .maybeSingle();
        if (p.error) {
          throw new Error("Não foi possível recuperar sua leitura.");
        }
        const progress = z
          .object({ page: z.number(), bookmark: z.string() })
          .nullable()
          .parse(p.data);
        setPage(progress?.page ?? 1);
        setBookmark(progress?.bookmark ?? "");
      }
      setOpened(item);
      setUrl(signed.data.signedUrl);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível abrir.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="editorial-wrap section-space">
      <p className="eyebrow text-terracotta-strong">Um acervo de repertórios</p>
      <h1 className="mt-3 text-5xl text-forest">Biblioteca BASE</h1>
      <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
        Livros, apostilas e repertórios para continuar estudando. Aqui você encontrará materiais
        próprios ou autorizados, conforme forem publicados pela equipe.
      </p>
      <label className="mt-7 block max-w-xl">
        Pesquisar no acervo
        <input
          className="form-input"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
          }}
        />
      </label>
      <p role="status" className="mt-5">
        {message}
      </p>
      {catalog.length > 0 && filtered.length === 0 ? (
        <section className="mt-9 rounded-2xl border border-border bg-cream p-8" aria-live="polite">
          <h2 className="text-3xl">Nenhum material encontrado</h2>
          <p className="mt-3">Tente outro título ou nome de autor.</p>
          <button type="button" className="editorial-button mt-5" onClick={() => setQ("")}>
            Limpar pesquisa
          </button>
        </section>
      ) : catalog.length > 0 ? (
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {filtered.map((item) => (
            <article key={item.id} className="border-t border-border pt-5">
              <p className="eyebrow text-terracotta-strong">
                {item.access_level === "public" ? "Material gratuito" : "Clube BASE"}
              </p>
              <h2 className="mt-4 text-3xl">{item.title}</h2>
              <p className="mt-2 text-sm">
                {item.author}
                {item.publication_year ? " · " + item.publication_year : ""}
              </p>
              <p className="mt-4 leading-relaxed">{item.description}</p>
              <p className="mt-4 text-xs text-muted-foreground">
                Licença: {item.license} · {item.distribution_rights}
              </p>
              <button
                type="button"
                className="editorial-button mt-5"
                disabled={busy}
                onClick={() => void open(item)}
              >
                Abrir material
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-9 rounded-2xl border border-border bg-cream p-8">
          <h2 className="text-3xl">O acervo está em preparação.</h2>
          <p className="mt-4">
            Nenhum material foi publicado ainda. Não disponibilizamos livros protegidos sem
            autorização.
          </p>
        </div>
      )}
      {opened && url && (
        <section className="mt-12 border-t border-border pt-7">
          <h2 className="text-3xl">{opened.title}</h2>
          <p className="mt-4 text-sm text-muted-foreground">
            O leitor usa o visualizador PDF do navegador. Informe a página atual abaixo para retomar
            depois; a rolagem do visualizador não é monitorada. A URL expira em 2 minutos: reabra o
            material se necessário.
          </p>
          <a
            className="text-link mt-5 inline-block"
            href={url + `#page=${page}`}
            target="_blank"
            rel="noreferrer"
          >
            Abrir em outra aba
          </a>
          <iframe
            title={`Leitor de ${opened.title}`}
            src={url + `#page=${page}&toolbar=${opened.allow_download ? 1 : 0}`}
            className="mt-5 h-[70vh] w-full border border-border"
          />
          {user && (
            <form
              className="mt-6 max-w-xl space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  const { error } = await getSupabase()
                    .from("reading_progress")
                    .upsert({ user_id: user.id, item_id: opened.id, page, bookmark });
                  setMessage(
                    error ? "Não foi possível salvar o marcador." : "Página e marcador salvos.",
                  );
                } catch {
                  setMessage("Não foi possível salvar o marcador. Tente novamente.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label className="block">
                Página atual
                <input
                  className="form-input"
                  type="number"
                  required
                  min={1}
                  value={page}
                  onChange={(e) => {
                    setPage(Number(e.target.value));
                  }}
                />
              </label>
              <label className="block">
                Marcador pessoal
                <textarea
                  className="form-input"
                  maxLength={2000}
                  value={bookmark}
                  onChange={(e) => {
                    setBookmark(e.target.value);
                  }}
                />
              </label>
              <button disabled={busy} className="editorial-button">
                Salvar leitura
              </button>
            </form>
          )}
          <p className="mt-5 text-xs text-muted-foreground">
            As regras de download representam a licença do material. O visualizador do navegador não
            oferece proteção DRM.
          </p>
        </section>
      )}
    </main>
  );
}
