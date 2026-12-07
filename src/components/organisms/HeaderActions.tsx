import Link from "next/link";
import { buttonClasses } from "@/components/atoms/Button";
import { Skeleton } from "@/components/atoms/Skeleton";
import { LegalMenu } from "@/components/organisms/LegalMenu";
import { ProfileMenu } from "@/components/organisms/ProfileMenu";
import { createClient } from "@/lib/supabase/server";

// Lado derecho del header: con sesión, el menú del perfil y a su derecha el menú legal (el pie de página se oculta);
// sin sesión, el botón "Ingresar" si la página lo pide.
export async function HeaderActions({ showSignIn }: { showSignIn: boolean }) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;

  if (!userId) {
    return showSignIn ? (
      <Link href="/ingresar" className={buttonClasses("secondary")}>
        Ingresar
      </Link>
    ) : null;
  }

  const { data } = await supabase.from("profiles").select("email, username, country_code, countries(name)").eq("id", userId).maybeSingle();
  // Relación muchos a uno: Supabase devuelve un objeto, aunque sin tipos generados lo infiere como arreglo.
  const country = data?.countries as unknown as { name: string } | null;

  return (
    <div className="flex items-center gap-1">
      {/* shortcut: sin perfil (error de lectura) no hay menú del perfil; mostrar un aviso si llega a pasar. */}
      {data && (
        <ProfileMenu
          profile={{
            email: data.email,
            username: data.username,
            countryCode: data.country_code,
            countryName: country?.name ?? data.country_code,
            // "email" es la identidad de correo y contraseña; quien solo ingresó con Google tiene ["google"].
            hasPassword: (auth.claims.app_metadata?.providers ?? ["email"]).includes("email"),
          }}
        />
      )}
      <LegalMenu />
    </div>
  );
}

// Mismo tamaño que lo que se mostrará: el botón "Ingresar" en las páginas que lo piden, los iconos del perfil y legal en el resto.
export function HeaderActionsSkeleton({ showSignIn }: { showSignIn: boolean }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Cargando tu sesión</span>
      {showSignIn ? (
        <Skeleton className="h-11 w-[5.75rem] rounded-full" />
      ) : (
        <div className="flex gap-1">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="size-11 rounded-full" />
        </div>
      )}
    </div>
  );
}
