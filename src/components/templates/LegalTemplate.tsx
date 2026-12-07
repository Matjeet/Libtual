import type { ReactNode } from "react";
import { MainTemplate } from "@/components/templates/MainTemplate";
import { LEGAL_EMAIL } from "@/lib/legal";

// Estilo de los enlaces dentro del texto legal.
export const LEGAL_LINK = "font-semibold underline underline-offset-4";

export function LegalEmail() {
  return (
    <a href={`mailto:${LEGAL_EMAIL}`} className={LEGAL_LINK}>
      {LEGAL_EMAIL}
    </a>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

// Páginas legales (términos, privacidad): texto largo sobre una tarjeta sólida, porque el fondo animado no deja leerlo.
// version: la del documento en la base de datos (p. ej. 1.0). updated: fecha de la última actualización (YYYY-MM-DD).
type LegalTemplateProps = { title: string; version: string; updated: string; children: ReactNode };

export function LegalTemplate({ title, version, updated, children }: LegalTemplateProps) {
  const date = new Date(`${updated}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
  return (
    <MainTemplate>
      <article className="-mx-4 flex flex-col gap-8 self-stretch bg-card px-4 py-8 leading-7 shadow-sm sm:mx-auto sm:w-full sm:max-w-3xl sm:rounded-2xl sm:p-10 sm:shadow-lg sm:ring-1 sm:ring-foreground/10 [&_li]:ml-5 [&_ul]:list-disc">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
          <p className="text-foreground/80">
            Versión {version} · Última actualización: {date}
          </p>
        </header>
        {children}
      </article>
    </MainTemplate>
  );
}
