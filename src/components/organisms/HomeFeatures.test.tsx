import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { HomeFeatures } from "./HomeFeatures";

describe("HomeFeatures", () => {
  test("explica las cuatro funciones con subtítulos", () => {
    render(<HomeFeatures />);
    expect(screen.getByRole("heading", { level: 2, name: "Qué puedes hacer en tu estantería virtual" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Registra tus lecturas",
      "Escribe tu opinión y tus citas",
      "Ordena tu estantería a tu gusto",
      "Decora tu habitación",
    ]);
    expect(screen.getByText(/márcalo como pendiente, leyendo o terminado/)).toBeInTheDocument();
    // La pizarra ordena por fecha o a mano y filtra por género: no ordena por género.
    expect(screen.getByText(/acomódalos a mano, ordénalos por fecha y fíltralos por género/)).toBeInTheDocument();
  });

  test("cierra con la invitación a crear la cuenta", () => {
    render(<HomeFeatures />);
    expect(screen.getByText("Libtual es gratis y funciona en el navegador de tu celular o de tu computador.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Crear mi estantería" })).toHaveAttribute("href", "/registro");
  });
});
