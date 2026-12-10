import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { HomeHero } from "./HomeHero";

// jsdom no implementa scrollIntoView.
const scrollIntoView = vi.fn();
beforeEach(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});
afterEach(() => {
  vi.restoreAllMocks();
  scrollIntoView.mockReset();
  window.scrollY = 0;
});

describe("HomeHero", () => {
  test("activa la detención de la portada en <html> solo mientras está en pantalla", () => {
    // Con cacheComponents, Next oculta la portada al navegar (Activity) y corre la limpieza: al salir se quita.
    const { unmount } = render(<HomeHero>hola</HomeHero>);
    expect(document.documentElement).toHaveAttribute("data-home-scroll");
    unmount();
    expect(document.documentElement).not.toHaveAttribute("data-home-scroll");
  });

  test("al enfocar algo del hero ya desvanecido, vuelve al inicio para que se vea", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <HomeHero>
        <a href="/registro">Comenzar</a>
      </HomeHero>,
    );
    window.scrollY = 662;
    fireEvent.focus(screen.getByRole("link", { name: "Comenzar" }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  test("si lo enfocado no cabe en la primera pantalla (pantallas bajas), baja lo justo para mostrarlo", () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <HomeHero>
        <a href="/registro">Comenzar</a>
      </HomeHero>,
    );
    window.scrollY = 662;
    fireEvent.focus(screen.getByRole("link", { name: "Comenzar" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", behavior: "instant" });
    expect(scrollIntoView.mock.contexts[0]).toBe(screen.getByRole("link", { name: "Comenzar" }));
  });

  test("si ya está arriba, enfocar no mueve el scroll", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <HomeHero>
        <a href="/registro">Comenzar</a>
      </HomeHero>,
    );
    fireEvent.focus(screen.getByRole("link", { name: "Comenzar" }));
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
