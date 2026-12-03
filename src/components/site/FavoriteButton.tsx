import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase/client";

export function FavoriteButton({
  kind,
  slug,
  title,
}: {
  kind: "artigo" | "receita" | "termo";
  slug: string;
  title: string;
}) {
  const { user, loading } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setSaved(false);
    setError("");
    setBusy(true);
    if (!user) {
      setBusy(false);
      return;
    }
    void getSupabase()
      .from("favorites")
      .select("slug")
      .eq("user_id", user.id)
      .eq("kind", kind)
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data, error: queryError }) => {
        if (active) {
          setSaved(data !== null);
          setError(queryError ? "Não foi possível consultar seu favorito." : "");
          setBusy(false);
        }
      });
    return () => {
      active = false;
    };
  }, [user, kind, slug]);
  if (loading) {
    return <span className="text-sm text-muted-foreground">Verificando caderno…</span>;
  }
  if (!user) {
    return (
      <Link to="/conta" className="text-link">
        Entre para salvar no caderno
      </Link>
    );
  }
  async function toggle() {
    if (!user) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const client = getSupabase();
      const result = saved
        ? await client
            .from("favorites")
            .delete()
            .eq("user_id", user.id)
            .eq("kind", kind)
            .eq("slug", slug)
        : await client.from("favorites").insert({ user_id: user.id, kind, slug, title });
      if (result.error) {
        throw result.error;
      }
      setSaved(!saved);
    } catch {
      setError("Não foi possível salvar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button
        type="button"
        className="text-link"
        aria-pressed={saved}
        disabled={busy || error.length > 0}
        onClick={() => void toggle()}
      >
        {busy ? "Aguarde…" : saved ? "Remover do caderno" : "Salvar no caderno"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm">
          {error}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              window.location.reload();
            }}
          >
            Recarregar
          </button>
        </p>
      )}
    </div>
  );
}
