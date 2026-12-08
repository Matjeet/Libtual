import { NextResponse, type NextRequest } from "next/server";
import { appUrl } from "@/lib/google-auth";
import { createClient } from "@/lib/supabase/server";

// Inicia el ingreso con Google: Supabase guarda en una cookie el verificador PKCE y devuelve la URL de Google.
// Al terminar, Google vuelve a /auth/callback. La URL de callback debe estar en Redirect URLs de Supabase.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: appUrl(request, "/auth/callback").toString(),
      // Deja elegir la cuenta aunque el navegador tenga una sola sesión de Google.
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) return NextResponse.redirect(appUrl(request, "/ingresar?error=google"), 303);
  return NextResponse.redirect(data.url, 303);
}
