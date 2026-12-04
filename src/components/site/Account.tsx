import "@/routes/checkout.css";
import { MemberAccess } from "./MemberAccess";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { useAuth, canEdit, canWrite, credentialsSchema, authError } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { MemberAcademy } from "@/components/academy/MemberAcademy";
import { ResultLink } from "./ResultLink";

const favoriteSchema = z.object({
  kind: z.enum(["artigo", "receita", "termo"]),
  slug: z.string(),
  title: z.string(),
});
const collectionSchema = z.object({ id: z.uuid(), name: z.string() });

export function Account({ next }: { next?: "clube" | undefined } = {}) {
  const auth = useAuth();
  const [mode, setMode] = useState<"login" | "register" | "recover" | "password">("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const feedback = useRef<HTMLDivElement>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (message || verificationEmail) feedback.current?.focus();
  }, [message, verificationEmail]);
  useEffect(() => {
    if (auth.recoveryRequired) {
      setMode("password");
      setPassword("");
      setConfirmation("");
    }
  }, [auth.recoveryRequired]);
  useEffect(() => {
    if (auth.user && !auth.loading && !auth.recoveryRequired && next === "clube")
      window.location.assign("/clube");
  }, [auth.user, auth.loading, auth.recoveryRequired, next]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const client = getSupabase();
      if (mode === "recover") {
        if (!z.email().safeParse(email).success) {
          throw new Error("Informe um e-mail válido.");
        }
        // No unconfigured redirect override. Recovery follows Supabase's trusted Site URL.
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: "https://basegastronomia.com.br/conta",
        });
        if (error) {
          throw new Error(authError(error.code));
        }
        setMessage(
          "Se o endereço estiver cadastrado, você receberá as instruções. O link usa o endereço autorizado nas configurações de autenticação.",
        );
      } else if (mode === "password") {
        if (!auth.user) {
          throw new Error("Entre na conta ou solicite um novo link de recuperação.");
        }
        if (password !== confirmation) {
          throw new Error("As senhas não coincidem.");
        }
        if (password.length < 10 || password.length > 128) {
          throw new Error("Use uma senha de 10 a 128 caracteres.");
        }
        const { error } = await client.auth.updateUser({ password });
        if (error) {
          throw new Error(authError(error.code));
        }
        auth.finishRecovery?.();
        setConfirmation("");
        setMessage("Senha atualizada.");
        setPassword("");
        setMode("login");
      } else {
        const valid =
          mode === "register"
            ? credentialsSchema.safeParse({ email, password })
            : z
                .object({ email: z.email(), password: z.string().min(1) })
                .safeParse({ email, password });
        if (!valid.success) {
          throw new Error(
            mode === "register"
              ? "Informe um e-mail válido e senha de 10 a 128 caracteres."
              : "Informe e-mail e senha.",
          );
        }
        if (mode === "register" && !name.trim())
          throw new Error("Informe seu nome para criar a conta gratuita.");
        const result =
          mode === "register"
            ? await client.auth.signUp({
                ...valid.data,
                options: {
                  data: { display_name: name.trim() },
                  emailRedirectTo: "https://basegastronomia.com.br/conta",
                },
              })
            : await client.auth.signInWithPassword(valid.data);
        if (result.error) {
          throw new Error(authError(result.error.code));
        }
        setPassword("");
        if (mode === "register") {
          if (result.data.session)
            setMessage("Sua conta gratuita está pronta. Você já pode usar seu espaço na BASE.");
          else {
            setVerificationEmail(valid.data.email);
            setResendAt(Date.now() + 60000);
            setMessage("");
          }
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (auth.loading) {
    return (
      <main className="editorial-wrap section-space" aria-busy="true">
        Verificando sua sessão…
      </main>
    );
  }
  return (
    <main className="editorial-wrap section-space base-account">
      <p className="eyebrow text-terracotta-strong">Seu espaço na BASE</p>
      <h1 className="mt-3 text-5xl text-forest">Minha conta</h1>
      {auth.error && (
        <p role="alert" className="mt-4">
          {auth.error}
        </p>
      )}
      <div
        ref={feedback}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className={message || verificationEmail ? "account-feedback" : ""}
      >
        {message}
        {verificationEmail && !auth.user && (
          <section aria-label="Confirme seu cadastro">
            <p className="eyebrow">Só falta confirmar seu e-mail</p>
            <h2 className="mt-3 text-3xl">Confira sua caixa de entrada.</h2>
            <p className="mt-4">
              Recebemos sua solicitação de cadastro para <strong>{verificationEmail}</strong>. Abra
              a mensagem e clique no link para ativar sua conta gratuita. Confira também Spam e
              Promoções.
            </p>
            <p className="mt-3 text-sm">
              Se você já tinha cadastro, entre com sua senha ou recupere o acesso. Por segurança,
              uma nova solicitação não confirma se esse endereço já existia.
            </p>
            <div className="mt-5 flex flex-wrap gap-5">
              <button
                className="editorial-button"
                disabled={busy}
                onClick={async () => {
                  if (Date.now() < resendAt) {
                    setMessage("Aguarde um minuto após o último envio antes de reenviar.");
                    return;
                  }
                  setBusy(true);
                  try {
                    const { error } = await getSupabase().auth.resend({
                      type: "signup",
                      email: verificationEmail,
                      options: { emailRedirectTo: "https://basegastronomia.com.br/conta" },
                    });
                    if (error) throw new Error(authError(error.code));
                    setResendAt(Date.now() + 60000);
                    setMessage(
                      "Solicitação de reenvio recebida. Confira seu e-mail e a pasta Spam.",
                    );
                  } catch (error) {
                    setMessage(
                      error instanceof Error ? error.message : "Não foi possível reenviar.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Reenviar confirmação
              </button>
              <button
                className="text-link"
                onClick={() => {
                  setVerificationEmail("");
                  setMessage("");
                  setMode("login");
                }}
              >
                Voltar para entrar
              </button>
            </div>
          </section>
        )}
      </div>
      {auth.user && mode !== "password" ? (
        <>
          <div className="my-8 flex flex-wrap items-center gap-5">
            <p>{auth.user.email}</p>
            <button
              type="button"
              className="text-link"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const { error } = await getSupabase().auth.signOut();
                setMessage(
                  error
                    ? "Não foi possível encerrar a sessão. Tente novamente."
                    : "Sessão encerrada.",
                );
                setBusy(false);
              }}
            >
              Sair da conta
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setMode("password");
              }}
            >
              Alterar senha
            </button>
            {canWrite(auth.roles) && (
              <Link to="/admin" className="editorial-button">
                Painel editorial
              </Link>
            )}
            {(canEdit(auth.roles) || auth.roles.includes("chef")) && (
              <Link to="/editor-culinario" className="editorial-button">
                Gerenciar receitas e dicionário
              </Link>
            )}
            {(canEdit(auth.roles) || auth.roles.includes("teacher")) && (
              <Link to="/gestao" className="editorial-button">
                Gerenciar cursos e acervo
              </Link>
            )}
          </div>
          <MemberAccess key={"access" + auth.user.id} userId={auth.user.id} />
          <MemberSpace
            key={auth.user.id}
            userId={auth.user.id}
            initialName={
              typeof auth.user.user_metadata?.["display_name"] === "string"
                ? auth.user.user_metadata["display_name"]
                : ""
            }
          />
          <MemberAcademy key={"academy" + auth.user.id} userId={auth.user.id} />
        </>
      ) : verificationEmail && mode !== "password" ? null : (
        <div className="mt-8 max-w-lg">
          {next === "clube" && (
            <p className="mb-5">
              Entre ou crie sua conta para continuar a assinatura. O acesso ficará vinculado a esta
              conta após a confirmação do pagamento.
            </p>
          )}
          {mode !== "password" && (
            <div className="mb-6 flex flex-wrap gap-5" role="group" aria-label="Acesso à conta">
              {(
                [
                  ["login", "Entrar"],
                  ["register", "Criar conta gratuita"],
                  ["recover", "Recuperar acesso"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  className="text-link aria-pressed:font-bold"
                  onClick={() => {
                    setMode(value);
                    setMessage("");
                    setPassword("");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="space-y-5">
            {mode === "register" && (
              <label className="block">
                Seu nome
                <input
                  required
                  className="form-input"
                  autoComplete="name"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            {mode !== "password" && (
              <label className="block">
                E-mail
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                  className="form-input"
                  maxLength={254}
                />
              </label>
            )}
            {mode !== "recover" && (
              <label className="block">
                {mode === "password" ? "Nova senha" : "Senha"}
                <input
                  required
                  type="password"
                  minLength={mode === "login" ? 1 : 10}
                  maxLength={128}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                  }}
                  className="form-input"
                />
              </label>
            )}
            {mode === "password" && (
              <label className="block">
                Confirmar nova senha
                <input
                  required
                  type="password"
                  minLength={10}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(e) => {
                    setConfirmation(e.target.value);
                  }}
                  className="form-input"
                />
              </label>
            )}
            <button type="submit" disabled={busy} className="editorial-button disabled:opacity-60">
              {busy
                ? "Aguarde…"
                : mode === "register"
                  ? "Criar conta gratuita"
                  : mode === "recover"
                    ? "Enviar instruções"
                    : mode === "password"
                      ? "Salvar nova senha"
                      : "Entrar"}
            </button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">
            A conta gratuita permite salvar leituras e organizar coleções. Os planos e a
            disponibilidade de contratação estão no Clube BASE. Nunca solicitamos sua senha fora
            deste formulário.
          </p>
        </div>
      )}
    </main>
  );
}

function MemberSpace({ userId, initialName }: { userId: string; initialName: string }) {
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [favorites, setFavorites] = useState<Array<z.infer<typeof favoriteSchema>>>([]);
  const [collections, setCollections] = useState<Array<z.infer<typeof collectionSchema>>>([]);
  const [items, setItems] = useState<
    Array<z.infer<typeof favoriteSchema> & { collection_id: string }>
  >([]);
  const [collectionName, setCollectionName] = useState("");
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    const client = getSupabase();
    const [profile, favs, cols, entries] = await Promise.all([
      client.from("profiles").select("display_name,bio").eq("id", userId).maybeSingle(),
      client
        .from("favorites")
        .select("kind,slug,title")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      client.from("collections").select("id,name").eq("owner_id", userId).order("created_at"),
      client.from("collection_items").select("collection_id,kind,slug,title"),
    ]);
    if (profile.error || favs.error || cols.error || entries.error) {
      throw new Error("Não foi possível carregar seu caderno.");
    }
    const p = z
      .object({ display_name: z.string(), bio: z.string() })
      .nullable()
      .parse(profile.data);
    setName(p?.display_name ?? initialName);
    setBio(p?.bio ?? "");
    setFavorites(z.array(favoriteSchema).parse(favs.data));
    setCollections(z.array(collectionSchema).parse(cols.data));
    setItems(z.array(favoriteSchema.extend({ collection_id: z.string() })).parse(entries.data));
  }, [userId, initialName]);
  useEffect(() => {
    let active = true;
    void load()
      .catch(() => {
        if (active) {
          setMessage("Não foi possível carregar seu caderno. Recarregue para tentar novamente.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [load]);
  async function action(run: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await run();
      await load();
      setMessage("Alterações salvas.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  if (loading) {
    return <p aria-busy="true">Carregando seu caderno…</p>;
  }
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
      <section>
        <h2 className="text-3xl text-forest">Meu perfil</h2>
        <form
          className="mt-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void action(async () => {
              const { error } = await getSupabase()
                .from("profiles")
                .upsert({ id: userId, display_name: name.trim(), bio });
              if (error) {
                throw new Error("Não foi possível salvar o perfil.");
              }
            });
          }}
        >
          <label className="block">
            Nome de exibição
            <input
              className="form-input"
              required
              maxLength={120}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
            />
          </label>
          <label className="block">
            Sobre você
            <textarea
              className="form-input min-h-28"
              maxLength={2000}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
              }}
            />
          </label>
          <button className="editorial-button" disabled={busy}>
            Salvar perfil
          </button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">
          Seu perfil é privado nesta etapa. Funções editoriais são atribuídas pela administração,
          separadamente da assinatura.
        </p>
        <div role="status" className="mt-5 text-sm">
          {message}
        </div>
      </section>
      <section>
        <h2 className="text-3xl text-forest">Meu caderno</h2>
        <p className="mt-3 text-muted-foreground">
          {favorites.length > 0
            ? "Suas leituras e receitas salvas."
            : "Seu caderno está vazio. Use Salvar nas páginas de artigos, receitas e termos."}
        </p>
        <form
          className="mt-6 flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void action(async () => {
              const { error } = await getSupabase()
                .from("collections")
                .insert({ owner_id: userId, name: collectionName.trim() });
              if (error) {
                throw new Error("Não foi possível criar a coleção.");
              }
              setCollectionName("");
            });
          }}
        >
          <label className="grow">
            Nova coleção
            <input
              className="form-input"
              required
              maxLength={100}
              value={collectionName}
              onChange={(e) => {
                setCollectionName(e.target.value);
              }}
            />
          </label>
          <button className="editorial-button self-end" disabled={busy}>
            Criar coleção
          </button>
        </form>
        <label className="mt-6 block">
          Coleção para organizar favoritos
          <select
            className="form-input"
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value);
            }}
          >
            <option value="">Selecione uma coleção</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <ul className="mt-6 divide-y divide-border">
          {favorites.map((f) => (
            <li key={f.kind + f.slug} className="py-4">
              <ResultLink result={{ ...f, summary: "" }} className="font-serif text-2xl">
                {f.title}
              </ResultLink>
              <div className="mt-3 flex flex-wrap gap-5 text-sm">
                <button
                  className="text-link"
                  disabled={busy || !selected}
                  onClick={() =>
                    void action(async () => {
                      const { error } = await getSupabase()
                        .from("collection_items")
                        .upsert({ collection_id: selected, ...f });
                      if (error) {
                        throw new Error("Não foi possível adicionar à coleção.");
                      }
                    })
                  }
                >
                  Adicionar à coleção
                </button>
                <button
                  className="text-link"
                  disabled={busy}
                  onClick={() =>
                    void action(async () => {
                      const { error } = await getSupabase()
                        .from("favorites")
                        .delete()
                        .eq("user_id", userId)
                        .eq("kind", f.kind)
                        .eq("slug", f.slug);
                      if (error) {
                        throw new Error("Não foi possível remover.");
                      }
                    })
                  }
                >
                  Remover favorito
                </button>
              </div>
            </li>
          ))}
        </ul>
        {collections.map((c) => (
          <div key={c.id} className="mt-8 border-t border-border pt-5">
            <h3 className="text-2xl">{c.name}</h3>
            <ul>
              {items
                .filter((i) => i.collection_id === c.id)
                .map((i) => (
                  <li key={i.kind + i.slug} className="mt-3 flex flex-wrap justify-between gap-3">
                    <ResultLink result={{ ...i, summary: "" }}>{i.title}</ResultLink>
                    <button
                      className="text-link"
                      disabled={busy}
                      onClick={() =>
                        void action(async () => {
                          const { error } = await getSupabase()
                            .from("collection_items")
                            .delete()
                            .eq("collection_id", c.id)
                            .eq("kind", i.kind)
                            .eq("slug", i.slug);
                          if (error) {
                            throw new Error("Não foi possível remover item.");
                          }
                        })
                      }
                    >
                      Remover da coleção
                    </button>
                  </li>
                ))}
            </ul>
            {!items.some((i) => i.collection_id === c.id) && (
              <p className="mt-2 text-sm text-muted-foreground">Coleção vazia.</p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
