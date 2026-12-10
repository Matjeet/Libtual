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
