import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { Article } from "@/content/types";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";
import { articleRowSchema, asArticle } from "@/lib/editorial";

export function ArticleBody({ article }: { article: Article }) {
  return (
    <div className="mt-10 space-y-6 text-lg leading-relaxed">
      {article.body.map((b, i) =>
        b.type === "h2" ? (
          <h2 key={i} className="pt-4 text-3xl">
            {b.text}
          </h2>
        ) : b.type === "quote" ? (
          <blockquote key={i} className="border-l-2 border-gold pl-6 font-serif text-2xl italic">
            {b.text}
          </blockquote>
        ) : (
          <p key={i}>{b.text}</p>
        ),
      )}
    </div>
  );
}

export function PremiumArticleReader({ slug }: { slug: string }) {
  const { user, loading } = useAuth();
  const [read, setRead] = useState<{ userId: string; article: Article } | null>(null);
  const [status, setStatus] = useState("Verificando acesso ao artigo…");
  useEffect(() => {
    let active = true;
    setRead(null);
    setStatus("Verificando acesso ao artigo…");
    if (loading || !user) {
      return;
    }
    void (async () => {
      try {
        // The database decides whether this JWT may read the premium body.
        const { data, error } = await getSupabase()
          .from("articles")
          .select("*")
          .eq("slug", slug)
          .eq("status", "published")
          .eq("access_level", "premium")
          .lte("published_at", new Date().toISOString())
          .maybeSingle();
        if (error) {
          throw new Error("Não foi possível verificar seu acesso. Tente recarregar a página.");
        }
        if (active) {
          if (data) {
            setRead({ userId: user.id, article: asArticle(articleRowSchema.parse(data)) });
          } else {
            setStatus("Sua conta não tem acesso ativo a este artigo.");
          }
        }
      } catch (error) {
        if (active) {
          setStatus(error instanceof Error ? error.message : "Não foi possível carregar o artigo.");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [slug, user?.id, loading]);
  if (!loading && user && read?.userId === user.id) {
    return <ArticleBody article={read.article} />;
  }
  return (
    <section
      className="mt-10 border-t border-border bg-cream p-7"
      aria-label="Acesso ao artigo exclusivo"
    >
      <h2 className="text-3xl text-forest">Leitura exclusiva do Clube BASE</h2>
      <p role="status" className="mt-4">
        {loading
          ? "Verificando sua sessão…"
          : user
            ? status
            : "Entre na sua conta para verificar o acesso ao texto completo."}
      </p>
      {!loading && !user && (
        <Link to="/conta" className="editorial-button mt-5">
          Entrar na conta
        </Link>
      )}
      <Link to="/clube" className="text-link mt-5 block">
        Consultar o Clube BASE
      </Link>
    </section>
  );
}
