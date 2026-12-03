import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { AuthContext } from "./auth-context";
import type { AuthState } from "./auth-context";
import { getSupabase } from "@/lib/supabase/client";

const rolesSchema = z.array(
  z.object({ role: z.enum(["admin", "superadmin", "editor", "chef", "columnist", "teacher"]) }),
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [recoveryUserId, setRecoveryUserId] = useState<string | null>(null);
  const finishRecovery = useCallback(() => {
    setRecoveryUserId(null);
  }, []);
  const [state, setState] = useState<AuthState>({
    user: null,
    roles: [],
    loading: true,
    error: "",
  });
  useEffect(() => {
    let active = true;
    let generation = 0;
    const client = getSupabase();
    async function refresh() {
      const current = ++generation;
      try {
        const { data, error } = await client.auth.getUser();
        if (!active || current !== generation) {
          return;
        }
        if (error || !data.user) {
          setState({ user: null, roles: [], loading: false, error: "" });
          return;
        }
        const roles = await client.from("user_roles").select("role").eq("user_id", data.user.id);
        if (!active || current !== generation) {
          return;
        }
        setState({
          user: data.user,
          roles: roles.error ? [] : rolesSchema.parse(roles.data).map((r) => r.role),
          loading: false,
          error: roles.error
            ? "Não foi possível consultar suas permissões. Tente recarregar a página."
            : "",
        });
      } catch {
        if (active && current === generation) {
          setState({
            user: null,
            roles: [],
            loading: false,
            error: "Não foi possível verificar sua sessão. Tente novamente.",
          });
        }
      }
    }
    void refresh();
    // Do not await Supabase calls inside onAuthStateChange: run after its lock is released.
    const { data } = client.auth.onAuthStateChange((event, session) => {
      // Invalidate in-flight lookups immediately, before the deferred refresh.
      generation++;
      setState((previous) =>
        session && previous.user?.id === session.user.id
          ? previous
          : { user: null, roles: [], loading: !!session, error: "" },
      );
      if (!session) {
        setRecoveryUserId(null);
        return;
      }
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryUserId(session.user.id);
      } else {
        setRecoveryUserId((previous) => (previous === session.user.id ? previous : null));
      }
      const eventGeneration = generation;
      setTimeout(() => {
        if (active && generation === eventGeneration) {
          void refresh();
        }
      }, 0);
    });
    return () => {
      active = false;
      generation++;
      data.subscription.unsubscribe();
    };
  }, []);
  const recoveryRequired = !!state.user && recoveryUserId === state.user.id;
  return (
    <AuthContext.Provider value={{ ...state, recoveryRequired, finishRecovery }}>
      {recoveryRequired && (
        <aside role="status" className="bg-forest px-5 py-4 text-center text-cream">
          Seu link de recuperação foi reconhecido.{" "}
          <Link to="/conta" className="underline underline-offset-4">
            Definir nova senha
          </Link>
        </aside>
      )}
      {children}
    </AuthContext.Provider>
  );
}
