import { createClient } from "@supabase/supabase-js";

// Cliente con la clave secreta: ignora RLS y usa la API de administración de Auth. Solo en el servidor (server
// actions y Server Components); SUPABASE_SECRET_KEY no lleva NEXT_PUBLIC_, así que nunca llega al navegador.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
