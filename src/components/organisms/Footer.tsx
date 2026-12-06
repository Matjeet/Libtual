import Link from "next/link";
import { Skeleton } from "@/components/atoms/Skeleton";
import { LEGAL_PAGES } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";

// Mismo fondo, borde, márgenes laterales y zoom desde 2xl que el header.
const FOOTER = "border-t border-accent bg-header text-surface-foreground 2xl:[zoom:1.3]";
const ROW = "flex flex-wrap items-center justify-center gap-x-6 px-4 py-2 sm:px-6 lg:px-8 xl:px-12";

// Pie de página con los enlaces legales, solo sin sesión: con sesión, esos enlaces están en el header (LegalMenu).
export async function Footer() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) return null;

  return (
    <footer className={FOOTER}>
      <nav aria-label="Información legal" className={ROW}>
        {LEGAL_PAGES.map(({ href, label }) => (
          <Link key={href} href={href} className="inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline">
            {label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}

// Mismo alto que el pie de página: cada enlace mide 44 px (h-5 + my-3). Cada bloque lleva el texto del enlace invisible,
// así mide exactamente lo mismo y pasa a dos filas en el mismo ancho de pantalla que el pie real.
export function FooterSkeleton() {
  return (
    <div role="status" aria-busy="true" className={FOOTER}>
      <span className="sr-only">Cargando el pie de página</span>
      <div className={ROW}>
        {LEGAL_PAGES.map(({ href, label }) => (
          <Skeleton key={href} className="my-3 h-5 select-none text-sm leading-5 text-transparent">
            {label}
          </Skeleton>
        ))}
      </div>
    </div>
  );
}
