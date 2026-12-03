import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode, FormEvent } from "react";
import { z } from "zod";
import { getSupabase } from "../lib/supabase";
import "./base-admin.css";

export const Route = createFileRoute("/membros")({
  head: () => ({
    meta: [{ title: "Meu caderno | BASE" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  component: Members,
});
const favoriteSchema = z.object({ slug: z.string(), title: z.string() });
type Favorite = z.infer<typeof favoriteSchema>;

function Members(): ReactNode {
  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [favorites, setFavorites] = useState<Array<Favorite>>([]);
  useEffect(() => {
    try {
      const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
        setUid(session?.user.id ?? null);
        setLoading(false);
      });
      return () => {
        data.subscription.unsubscribe();
      };
    } catch {
      setLoading(false);
      setNotice("Conexão indisponível.");
      return;
    }
  }, []);
  useEffect(() => {
    let active = true;
    setFavorites([]);
    if (uid === null) {
      return () => {
        active = false;
      };
    }
    async function load(): Promise<void> {
      try {
        const result = await getSupabase()
          .from("favorites")
          .select("slug,title")
          .eq("user_id", uid)
          .eq("kind", "receita")
          .order("created_at", { ascending: false });
        if (result.error !== null) {
          throw new Error(result.error.message);
        }
        const rows = z.array(favoriteSchema).parse(result.data);
        if (active) {
          setFavorites(rows);
        }
      } catch {
        if (active) {
          setNotice("Não foi possível carregar seu caderno.");
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [uid]);
  async function authenticate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const client = getSupabase();
      const result = register
        ? await client.auth.signUp({ email, password })
        : await client.auth.signInWithPassword({ email, password });
      if (result.error !== null) {
        throw new Error(result.error.message);
      }
      setPassword("");
      if (register) {
        setNotice("Cadastro solicitado. Confira seu e-mail para confirmação, se necessário.");
      }
    } catch {
      setNotice("Não foi possível concluir o acesso. Verifique seus dados e tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  async function signOut(): Promise<void> {
    try {
      const result = await getSupabase().auth.signOut();
      if (result.error !== null) {
        throw new Error(result.error.message);
      }
      setFavorites([]);
      setNotice("");
    } catch {
      setNotice("Não foi possível sair.");
    }
  }
  async function remove(slug: string): Promise<void> {
    if (uid === null || busy) {
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const result = await getSupabase()
        .from("favorites")
        .delete()
        .eq("user_id", uid)
        .eq("kind", "receita")
        .eq("slug", slug);
      if (result.error !== null) {
        throw new Error(result.error.message);
      }
      setFavorites((previous) => previous.filter((item) => item.slug !== slug));
      setNotice("Receita removida.");
    } catch {
      setNotice("Não foi possível remover a receita.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ba" lang="pt-BR">
      <header className="ba-header">
        <a className="ba-brand" href="/">
          BASE<small>PORTAL GASTRONÔMICO</small>
        </a>
        <span>Meu caderno</span>
        {uid === null ? (
          <a href="/">Voltar ao portal</a>
        ) : (
          <button
            type="button"
            onClick={() => {
              void signOut();
            }}
          >
            Sair
          </button>
        )}
      </header>
      <main className="ba-main">
        {notice.length > 0 ? (
          <p role="status" className="ba-notice">
            {notice}
          </p>
        ) : null}
        {loading ? (
          <p role="status">Carregando...</p>
        ) : uid === null ? (
          <section className="ba-login">
            <p className="ba-eyebrow">CLUBE BASE GRATUITO</p>
            <h1>{register ? "Crie sua conta" : "Entre na BASE"}</h1>
            <p>Salve suas receitas favoritas e encontre-as em qualquer dispositivo.</p>
            <form
              onSubmit={(event) => {
                void authenticate(event);
              }}
            >
              <label>
                E-mail
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                  }}
                />
              </label>
              <label>
                Senha
                <input
                  required
                  type="password"
                  minLength={8}
                  autoComplete={register ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                  }}
                />
              </label>
              <button type="submit" disabled={busy}>
                {busy ? "Conectando..." : register ? "Criar conta" : "Entrar"}
              </button>
            </form>
            <button
              type="button"
              className="ba-secondary"
              onClick={() => {
                setRegister(!register);
              }}
            >
              {register ? "Já tenho conta" : "Criar conta gratuita"}
            </button>
          </section>
        ) : (
          <section className="ba-panel">
            <p className="ba-eyebrow">CLUBE BASE</p>
            <h1>Meu caderno de receitas</h1>
            <p>{favorites.length} receita(s) salva(s)</p>
            {favorites.length === 0 ? (
              <p>Seu caderno está vazio. Explore as receitas para começar.</p>
            ) : (
              favorites.map((item) => (
                <div
                  key={item.slug}
                  className="ba-title"
                  style={{ borderTop: "1px solid #ded9ca", padding: "15px 0" }}
                >
                  <a href={"/#" + encodeURIComponent(item.slug)}>{item.title}</a>
                  <button
                    type="button"
                    className="ba-secondary"
                    disabled={busy}
                    onClick={() => {
                      void remove(item.slug);
                    }}
                  >
                    Remover
                  </button>
                </div>
              ))
            )}
            <a href="/#receitas">Explorar receitas</a>
          </section>
        )}
      </main>
    </div>
  );
}
