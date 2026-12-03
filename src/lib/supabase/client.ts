import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente do Supabase externo do projeto BASE (ref ftrooxptrpdrqkrbzels).
 * Usa APENAS a chave publicável; a service_role nunca entra neste repositório.
 * Na Fase 1 nenhum módulo lê/escreve dados: o schema ainda não foi aplicado (ver DATABASE.md).
 */
const FALLBACK_URL = "https://ftrooxptrpdrqkrbzels.supabase.co";
const FALLBACK_PUBLISHABLE_KEY = "sb_publishable_Wqj2MVBODCHByod9F7cvUA_3ACiLFKL";

let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  if (typeof window === "undefined") {
    throw new TypeError(
      "O cliente de navegador não pode compartilhar sessões no servidor. Use um cliente por requisição para SSR autenticado.",
    );
  }
  if (!client) {
    const url = import.meta.env["VITE_SUPABASE_URL"] ?? FALLBACK_URL;
    const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? FALLBACK_PUBLISHABLE_KEY;
    client = createClient(url, key, {
      auth: { persistSession: typeof window !== "undefined", autoRefreshToken: true },
    });
  }
  return client;
}
