import { NextResponse, type NextRequest } from "next/server";
import { appUrl, inheritsUnconfirmedAccount } from "@/lib/google-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Vuelta de Google: cambia el código por la sesión y lleva a /inicio, o a /completar-perfil si todavía no hay perfil.
export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(appUrl(request, path), 303);
  const code = request.nextUrl.searchParams.get("code");
  // Sin código: la persona canceló en Google o Google devolvió un error.
  if (!code) return to("/ingresar?error=google");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return to("/ingresar?error=google");

  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("created_at").eq("id", data.user.id).maybeSingle();

  if (profile && inheritsUnconfirmedAccount(data.user, profile.created_at)) {
    // La cuenta era de un registro sin confirmar con este correo: se borra con todo lo suyo y se vuelve a ingresar con
    // Google, que esta vez crea una cuenta nueva y limpia. Si no se puede borrar, no se deja la sesión abierta.
    const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
    await supabase.auth.signOut({ scope: "local" });
    return to(deleteError ? "/ingresar?error=google" : "/auth/google");
  }

  return to(profile ? "/inicio" : "/completar-perfil");
}
