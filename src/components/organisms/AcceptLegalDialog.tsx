"use client";

import { useEffect, useRef } from "react";
import { AcceptLegalForm } from "@/components/organisms/AcceptLegalForm";
import type { LegalDocs } from "@/lib/legal";

const TITLES = {
  terms: "Actualizamos los términos y condiciones",
  privacy: "Actualizamos la política de privacidad",
  both: "Actualizamos los términos y condiciones y la política de privacidad",
} as const;

// Modal de /inicio para quien debe aceptar de nuevo los documentos legales (must_accept_legal). Nombra solo los que
// cambiaron. No se puede cerrar: la privacidad promete pedir la aceptación antes de seguir usando Libtual. Al
// aceptar, /inicio se vuelve a renderizar sin el modal.
export function AcceptLegalDialog({ docs }: { docs: LegalDocs }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="accept-legal-title"
      // closedby="none" evita el cierre con Escape o el gesto atrás donde está soportado (Chrome 134+, Firefox 141+).
      // Donde no, Chrome lanza un cancel que no siempre se puede cancelar (close watchers): si se cierra, se vuelve a abrir.
      closedby="none"
      onCancel={(event) => event.preventDefault()}
      onClose={(event) => event.currentTarget.showModal()}
      // Mismas medidas que los demás modales (DeleteAccount, ChangePassword): hasta 375 px ocupa todo el ancho con menos padding.
      // 2xl:[zoom:1.3]: el de eliminar cuenta lo hereda del header y la habitación no tiene zoom, así quedan del mismo tamaño.
      className="m-auto w-full max-w-md rounded-2xl bg-card p-4 min-[375px]:w-[calc(100%-2rem)] min-[375px]:p-6 2xl:[zoom:1.3] text-foreground shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <h2 id="accept-legal-title" className="text-xl font-semibold">
        {docs.terms && docs.privacy ? TITLES.both : docs.terms ? TITLES.terms : TITLES.privacy}
      </h2>
      <p className="mt-2 text-foreground/80">{docs.terms && docs.privacy ? "Léelos y acéptalos" : "Léelo y acéptalo"} para seguir usando Libtual.</p>
      <AcceptLegalForm docs={docs} />
    </dialog>
  );
}
