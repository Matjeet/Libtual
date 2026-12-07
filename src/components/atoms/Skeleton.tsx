import type { ReactNode } from "react";

// Bloque de carga decorativo: el contenedor que lo usa debe anunciar el estado de carga.
// children (opcional): un texto invisible que le da al bloque el ancho exacto del texto real.
export function Skeleton({ className = "", children }: { className?: string; children?: ReactNode }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-lg bg-foreground/10 motion-reduce:animate-none ${className}`}>
      {children}
    </div>
  );
}
