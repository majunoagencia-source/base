import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

const configSchema = z.object({
  url: z.url(),
  publishableKey: z.string().startsWith("sb_publishable_"),
});

let browserClient: SupabaseClient | undefined;

// Browser client only. Server authentication must use a per-request client.
export function getSupabase(): SupabaseClient {
  if (typeof window === "undefined") {
    throw new TypeError("Use getSupabase somente no navegador.");
  }

  if (browserClient === undefined) {
    const url: unknown = import.meta.env["VITE_SUPABASE_URL"];
    const publishableKey: unknown = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    const config = configSchema.parse({
      url,
      publishableKey,
    });
    browserClient = createClient(config.url, config.publishableKey);
  }

  return browserClient;
}
