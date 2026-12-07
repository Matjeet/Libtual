"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { LEGAL_PAGES } from "@/lib/legal";

// Con sesión no se muestra el pie de página: los enlaces legales quedan en el header, a la derecha del perfil.
// Se cierra igual que el menú del perfil: clic afuera, Escape o al elegir un enlace.
export function LegalMenu() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const onOutsidePointer = useEffectEvent((event: PointerEvent) => {
    if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
  });
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    setOpen(false);
    triggerRef.current?.focus();
  });

  useEffect(() => {
    if (!open) return;
    document.addEventListener("pointerdown", onOutsidePointer);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onOutsidePointer);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <div ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Información legal"
        aria-expanded={open}
        aria-controls="legal-menu"
        onClick={() => setOpen(!open)}
        className="inline-flex size-11 items-center justify-center rounded-full transition hover:bg-foreground/10"
      >
        {/* Más pequeño que el icono del perfil (size-7) para que no compitan; el botón sigue midiendo 44 px. */}
        <CircleAlert aria-hidden="true" className="size-5" />
      </button>

      {open && (
        // Mismo panel que el menú del perfil: ancho del header en celular; desde sm, 16 rem bajo el icono.
        <nav
          id="legal-menu"
          aria-label="Información legal"
          className="absolute inset-x-4 top-full mt-4 rounded-2xl bg-card p-3 text-foreground shadow-lg ring-1 ring-foreground/10 sm:left-auto sm:right-6 sm:w-64 lg:right-8 xl:right-12"
        >
          {/* Pico de la burbuja, centrado bajo el icono (el panel y el icono comparten borde derecho). */}
          <span
            aria-hidden="true"
            className="absolute -top-2.5 right-3 size-5 rotate-45 rounded-tl-[3px] border-l border-t border-foreground/10 bg-card"
          />
          <ul className="relative flex flex-col">
            {LEGAL_PAGES.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-3 transition hover:bg-foreground/10">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
