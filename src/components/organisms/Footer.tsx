import { Copyright } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/atoms/LogoMark";
import { Skeleton } from "@/components/atoms/Skeleton";
import { LEGAL_PAGES } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";

// Mismo fondo, borde, márgenes laterales y zoom desde 2xl que el header.
// snap-end: en la portada (la única con scroll-snap) el scroll también puede detenerse en el pie.
const FOOTER = "snap-end border-t border-accent bg-header text-surface-foreground 2xl:[zoom:1.3]";
// Mobile-first: marca arriba y enlaces debajo, centrados; desde sm, marca a la izquierda y enlaces a la derecha.
const ROW = "flex flex-col items-center px-4 py-2 sm:flex-row sm:justify-between sm:px-6 lg:px-8 xl:px-12";
const LINKS = "flex flex-wrap items-center justify-center gap-x-6";

// Logo, nombre y ©, con opacidad para que no compita con los enlaces.
function FooterBrand() {
  return (
    <p className="flex min-h-11 items-center gap-2 text-sm font-semibold opacity-60">
      <LogoMark className="h-6 w-auto shrink-0" />
      Libtual
      <Copyright aria-hidden="true" className="size-4" />
      <span className="sr-only">Todos los derechos reservados</span>
    </p>
  );
}

// Pie de página con los enlaces legales, solo sin sesión: con sesión, esos enlaces están en el header (LegalMenu).
export async function Footer() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) return null;

  return (
    <footer className={FOOTER}>
      <div className={ROW}>
        <FooterBrand />
        <nav aria-label="Información legal" className={LINKS}>
          {LEGAL_PAGES.map(({ href, label }) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

// Mismas medidas que el pie de página: cada enlace mide 44 px (h-5 + my-3) y lleva su texto invisible, así pasa a dos
// filas en el mismo ancho de pantalla que el pie real. La marca se dibuja invisible con un bloque encima, por lo mismo.
export function FooterSkeleton() {
  return (
    <div role="status" aria-busy="true" className={FOOTER}>
      <span className="sr-only">Cargando el pie de página</span>
      <div className={ROW}>
        <div aria-hidden="true" className="relative">
          <div className="invisible">
            <FooterBrand />
          </div>
          <Skeleton className="absolute inset-x-0 inset-y-3" />
        </div>
        <div className={LINKS}>
          {LEGAL_PAGES.map(({ href, label }) => (
            <Skeleton key={href} className="my-3 h-5 select-none text-sm leading-5 text-transparent">
              {label}
            </Skeleton>
          ))}
        </div>
      </div>
    </div>
  );
}
