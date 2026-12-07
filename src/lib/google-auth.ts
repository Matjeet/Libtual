import type { User } from "@supabase/supabase-js";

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
