import { Suspense } from "react";
import { Logo } from "@/components/atoms/Logo";
import { HeaderActions, HeaderActionsSkeleton } from "@/components/organisms/HeaderActions";

// El botón "Ingresar" está oculto por defecto: solo lo muestran las páginas que lo indican (hoy `/` y `/registro`).
// Con sesión iniciada se muestra el menú del perfil en su lugar.
// sticky top-0: el header queda fijo arriba al hacer scroll (p. ej. en términos y privacidad). También posiciona el
// menú del perfil. z-30: por encima del contenido, incluso de los flotantes como el calendario (z-20).
// Desde 2xl, zoom agranda todo el header un 30 % (alto, logo, botones y menú), como el zoom del navegador.
export function Header({ showSignIn = false }: { showSignIn?: boolean }) {
  return (
    <header className="sticky top-0 z-30 2xl:[zoom:1.3] border-b border-accent bg-header text-surface-foreground">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 xl:px-12">
        <Logo />
        <Suspense fallback={<HeaderActionsSkeleton showSignIn={showSignIn} />}>
          <HeaderActions showSignIn={showSignIn} />
        </Suspense>
      </div>
    </header>
  );
}
