"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/atoms/Button";
import { AcceptLegalForm } from "@/components/organisms/AcceptLegalForm";
import { signOut } from "@/lib/auth";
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
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-card p-6 text-foreground shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <h2 id="accept-legal-title" className="text-xl font-semibold">
        {docs.terms && docs.privacy ? TITLES.both : docs.terms ? TITLES.terms : TITLES.privacy}
      </h2>
      <p className="mt-3">{docs.terms && docs.privacy ? "Léelos y acéptalos" : "Léelo y acéptalo"} para seguir usando Libtual.</p>
      <div className="mt-4 flex flex-col items-center gap-2">
        <AcceptLegalForm docs={docs} />
        <form action={signOut}>
          <Button type="submit" variant="ghost">
            Cerrar sesión
          </Button>
        </form>
      </div>
    </dialog>
  );
}
