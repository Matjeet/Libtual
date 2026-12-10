import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refresca la sesión de Supabase en cada request y hace redirecciones optimistas.
// La verificación real de acceso se hace en cada página.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  const signedInOnly = ["/inicio", "/completar-perfil", "/aceptar-documentos"];
  if (!isAuthenticated && signedInOnly.some((path) => pathname.startsWith(path))) {
    return NextResponse.redirect(new URL("/ingresar", request.url));
  }
  // Con sesión, la entrada a la aplicación es /inicio: la raíz, el registro, el login, la confirmación del correo y la
  // contraseña nueva (al recuperarla) son solo para visitantes.
  const guestOnly = ["/registro", "/ingresar", "/verificar-correo", "/nueva-contrasena"];
  if (isAuthenticated && (pathname === "/" || guestOnly.some((path) => pathname.startsWith(path)))) {
    return NextResponse.redirect(new URL("/inicio", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
