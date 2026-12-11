"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { AcceptCheckbox } from "@/components/molecules/AcceptCheckbox";
import { signOut } from "@/lib/auth";
import type { LegalDocs } from "@/lib/legal";
import { acceptLegal, type AcceptLegalState } from "@/lib/legal-actions";
import { validateField } from "@/lib/registration";

type Field = "terms" | "privacy";
const LINK = "inline-block font-semibold underline underline-offset-4";

// Las casillas del registro, solo para los documentos que cambiaron (docs), para aceptar sus versiones nuevas. Los botones
// van en la fila de los demás modales; "Cerrar sesión" envía el mismo formulario a signOut, sin validar las casillas.
export function AcceptLegalForm({ docs }: { docs: LegalDocs }) {
  const [state, formAction, pending] = useActionState<AcceptLegalState, FormData>(acceptLegal.bind(null, docs), {});
  const [checked, setChecked] = useState<Record<Field, boolean>>({ terms: false, privacy: false });
  // Una casilla muestra su error al salir de ella sin marcarla, como en el registro.
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});

  const errorFor = (field: Field) =>
    (touched[field] && validateField(field, { [field]: checked[field] ? "on" : "" })) || state.fieldErrors?.[field];
  const checkbox = (field: Field) => ({
    id: field,
    error: errorFor(field),
    checked: checked[field],
    onChange: (value: boolean) => setChecked((current) => ({ ...current, [field]: value })),
    onBlur: () => setTouched((current) => ({ ...current, [field]: true })),
  });

  return (
    <form action={formAction} className="mt-4 flex flex-col" noValidate>
      <div className="flex flex-col">
        {docs.terms && (
          <AcceptCheckbox {...checkbox("terms")} large>
            Acepto los{" "}
            <Link href="/terminos" target="_blank" rel="noopener noreferrer" className={LINK}>
              términos y condiciones
            </Link>
          </AcceptCheckbox>
        )}
        {docs.privacy && (
          <AcceptCheckbox {...checkbox("privacy")} large>
            Acepto la{" "}
            <Link href="/privacidad" target="_blank" rel="noopener noreferrer" className={LINK}>
              política de privacidad
            </Link>
          </AcceptCheckbox>
        )}
      </div>

      {!pending && state.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}

      <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="submit" variant="ghost" formAction={signOut} disabled={pending}>
          Cerrar sesión
        </Button>
        <Button type="submit" disabled={(docs.terms && !checked.terms) || (docs.privacy && !checked.privacy) || pending}>
          {pending ? "Guardando..." : "Aceptar y continuar"}
        </Button>
      </div>
    </form>
  );
}
