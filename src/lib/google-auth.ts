import type { User } from "@supabase/supabase-js";

// Dirección de esta app con el host que pidió el navegador. En un route handler, request.url trae el host donde escucha
// el servidor (0.0.0.0 en desarrollo): esa URL de vuelta no está en Redirect URLs y Supabase manda a la Site URL.
export function appUrl(request: Request, path: string): URL {
  const url = new URL(path, request.url);
  const host = request.headers.get("host");
  if (host) url.host = host;
  return url;
}

// Si alguien se registró con correo y contraseña usando un correo ajeno y nunca lo confirmó, cuando el dueño real
// ingresa con Google Supabase une ambas cuentas y borra la identidad sin confirmar. El dueño heredaría el perfil (y
// quizá la contraseña) de esa otra persona. Se reconoce porque la cuenta no tiene identidad de correo pero su perfil
// es anterior a la identidad de Google: un perfil completado tras ingresar con Google siempre es posterior.
export function inheritsUnconfirmedAccount(user: Pick<User, "identities">, profileCreatedAt: string): boolean {
  const identities = user.identities ?? [];
  if (identities.some((identity) => identity.provider === "email")) return false;
  const google = identities.find((identity) => identity.provider === "google");
  return Boolean(google?.created_at) && new Date(profileCreatedAt) < new Date(google!.created_at!);
}
