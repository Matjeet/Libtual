import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Inicia el ingreso con Google: Supabase guarda en una cookie el verificador PKCE y devuelve la URL de Google.
// Al terminar, Google vuelve a /auth/callback. La URL de callback debe estar en Redirect URLs de Supabase.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("/auth/callback", request.url).toString(),
      // Deja elegir la cuenta aunque el navegador tenga una sola sesión de Google.
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) return NextResponse.redirect(new URL("/ingresar?error=google", request.url), 303);
  return NextResponse.redirect(data.url, 303);
}
