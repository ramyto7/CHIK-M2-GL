import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
// Les deux noms sont acceptés : ANON_KEY (gestion) et PUBLISHABLE_KEY (client).
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ""
).trim();

function getConfigError(url: string, publishableKey: string): string | null {
  if (!url || url.includes("your-project-ref")) {
    return "Missing VITE_SUPABASE_URL in .env.local (in the project root).";
  }
  if (!/^https?:\/\/.+/i.test(url)) {
    return "VITE_SUPABASE_URL in .env.local must start with https:// or http://.";
  }
  if (!publishableKey || publishableKey.includes("your-supabase-publishable-key")) {
    return "Missing VITE_SUPABASE_ANON_KEY in .env.local (in the project root).";
  }
  return null;
}

export const supabaseConfigError = getConfigError(supabaseUrl, supabasePublishableKey);
export const isSupabaseConfigured = supabaseConfigError === null;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
