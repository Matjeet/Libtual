"use client";

import { useLayoutEffect, type ReactNode } from "react";

// Primera pantalla de la portada. Mientras está en pantalla marca <html> con data-home-scroll, que activa en globals.css
// la detención del scroll. Va en <html> y no con :has(): con cacheComponents, Next deja la portada oculta en el documento al
// navegar (Activity), y la limpieza del efecto quita la marca para que las otras páginas no hereden la detención.
export function HomeHero({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    document.documentElement.dataset.homeScroll = "";
    return () => {
      delete document.documentElement.dataset.homeScroll;
    };
  }, []);

  return (
    <div
      data-parallax="hero"
      // Con el parallax el hero queda desvanecido al bajar: si el teclado enfoca algo suyo (Shift+Tab), se vuelve al inicio.
      // Al instante: el navegador corta un desplazamiento suave cuando lleva el elemento enfocado a la vista. Si lo enfocado
      // no cabe en la primera pantalla (pantallas bajas), se baja lo justo para mostrarlo entero.
      onFocus={(event) => {
        if (window.scrollY === 0) return;
        window.scrollTo({ top: 0, behavior: "instant" });
        event.target.scrollIntoView({ block: "nearest", behavior: "instant" });
      }}
      className="flex min-h-[calc(100svh-65px-3rem)] flex-col 2xl:min-h-[calc((100svh-84.5px)/1.3-3rem)]"
    >
      {children}
    </div>
  );
}
