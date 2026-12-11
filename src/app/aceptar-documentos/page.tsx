import type { Metadata } from "next";
import { Button } from "@/components/atoms/Button";
import { AcceptLegalForm } from "@/components/organisms/AcceptLegalForm";
import { AuthTemplate } from "@/components/templates/AuthTemplate";
import { LegalEmail } from "@/components/templates/LegalTemplate";
import { signOut } from "@/lib/auth";

// /inicio trae aquí a quien aceptó una versión anterior de los términos o de la privacidad. No se indexa.
export const metadata: Metadata = { title: "Acepta los cambios", robots: { index: false, follow: false } };

export default function AcceptLegalPage() {
  return (
    <AuthTemplate
      title="Acepta los cambios"
      brandTitle="Actualizamos nuestros documentos"
      brandDescription="Léelos y acéptalos para seguir usando tu estantería."
      formSide="right"
    >
      <p className="max-w-sm text-center">
        Actualizamos los términos y condiciones y la política de privacidad. Léelos y acéptalos para seguir usando Libtual.
      </p>
      <AcceptLegalForm docs={{ terms: true, privacy: true }} />
      <p className="max-w-sm text-center text-sm text-foreground/70">
        Si no estás de acuerdo, puedes cerrar sesión. Para eliminar tu cuenta, escríbenos a <LegalEmail />.
      </p>
      <form action={signOut}>
        <Button type="submit" variant="ghost">
          Cerrar sesión
        </Button>
      </form>
    </AuthTemplate>
  );
}
