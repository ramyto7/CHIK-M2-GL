// Client Supabase pour les écrans du personnel : même client que le reste du
// site, mais garanti non nul (message clair si .env.local est incomplet).
import { supabase as client, supabaseConfigError } from "./supabase";

if (!client) throw new Error(supabaseConfigError ?? "Supabase n'est pas configuré.");

export const supabase = client;
