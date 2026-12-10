import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { homeJsonLd } from "@/lib/seo";
import Home from "./page";

// El header y el pie leen la sesión: aquí solo importa el contenido de la portada.
vi.mock("@/components/templates/MainTemplate", () => ({ MainTemplate: ({ children }: { children: ReactNode }) => <>{children}</> }));

describe("portada", () => {
  test("el único H1 dice que Libtual es una estantería virtual; el saludo va aparte", () => {
    render(<Home />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings.map((heading) => heading.textContent)).toEqual(["Tu estantería virtual de libros leídos y por leer"]);
    expect(screen.getByText(/^Bienvenid/).closest("h1, h2, h3, h4, h5, h6")).toBeNull();
    expect(
      screen.getByText(
        "Guarda los libros que has leído, los que estás leyendo y los que quieres leer, con tu opinión y tu cita favorita, en una habitación que decoras a tu gusto.",
      ),
    ).toBeInTheDocument();
  });

  test("muestra las funciones y no promete ver a otros lectores", () => {
    const { container } = render(<Home />);
    expect(screen.getByRole("heading", { level: 2, name: "Qué puedes hacer en tu estantería virtual" })).toBeInTheDocument();
    expect(container.textContent).not.toContain("otros lectores");
  });

  test("incluye los datos estructurados", () => {
    const { container } = render(<Home />);
    expect(container.querySelector('script[type="application/ld+json"]')?.innerHTML).toBe(homeJsonLd());
  });
});

describe("portada: flecha y scroll", () => {
  test("una flecha lleva a la pantalla de funciones (su contenedor, no el título, que queda más abajo del punto de detención)", () => {
    const { container } = render(<Home />);
    expect(screen.getByRole("link", { name: "Ver qué puedes hacer en Libtual" })).toHaveAttribute("href", "#que-puedes-hacer");
    expect(container.querySelector("#que-puedes-hacer")).toHaveAttribute("data-snap-features");
  });

  test("marca la primera pantalla y la tarjeta para la detención y el parallax", () => {
    const { container } = render(<Home />);
    const hero = container.querySelector('[data-parallax="hero"]');
    expect(hero).toContainElement(screen.getByRole("heading", { level: 1 }));
    expect(hero).toContainElement(screen.getByRole("link", { name: "Ver qué puedes hacer en Libtual" }));
    expect(container.querySelector('[data-parallax="features"]')).toContainElement(screen.getByRole("heading", { level: 2 }));
    // Los puntos de detención van fuera de lo que se anima: el inicio antes del hero y la tarjeta en su contenedor.
    expect(container.querySelector("[data-snap-start]")?.closest("[data-parallax]")).toBeNull();
    expect(container.querySelector("[data-snap-features]")).toContainElement(container.querySelector('[data-parallax="features"]') as HTMLElement);
  });
});
