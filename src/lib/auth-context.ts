import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
export type AuthState = {
  user: User | null;
  roles: Array<string>;
  loading: boolean;
  error: string;
  recoveryRequired?: boolean;
  finishRecovery?: () => void;
};
export const AuthContext = createContext<AuthState>({
  user: null,
  roles: [],
  loading: true,
  error: "",
});

export function useAuth() {
  return useContext(AuthContext);
}
export function canEdit(roles: Array<string>) {
  return roles.some((r) => ["admin", "superadmin", "editor"].includes(r));
}
export function canWrite(roles: Array<string>) {
  return roles.some((role) =>
    ["admin", "superadmin", "editor", "chef", "columnist", "teacher"].includes(role),
  );
}

export const credentialsSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(10, "Use pelo menos 10 caracteres.").max(128),
});
export function authError(code?: string) {
  if (code === "email_address_not_authorized" || code === "email_send_failed")
    return "O serviço de e-mail não conseguiu concluir o envio. Tente novamente mais tarde ou avise a equipe BASE.";
  if (code === "user_already_exists" || code === "email_exists")
    return "Já existe uma conta com esses dados. Entre ou recupere seu acesso.";
  if (code === "invalid_credentials") {
    return "E-mail ou senha inválidos.";
  }
  if (code === "email_not_confirmed") {
    return "Confirme seu e-mail antes de entrar.";
  }
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") {
    return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  }
  if (code === "weak_password") {
    return "Escolha uma senha mais forte, com pelo menos 10 caracteres.";
  }
  return "Não foi possível concluir. Confira os dados e tente novamente.";
}
