import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { AuthNotice } from "./AuthNotice";

describe("AuthNotice", () => {
  test("después de cambiar la contraseña", () => {
    render(<AuthNotice value="contrasena" accept="contrasena" />);
    expect(screen.getByRole("status")).toHaveTextContent("Tu contraseña cambió. Ingresa con la nueva.");
  });

  test("después de borrar una cuenta sin confirmar", () => {
    render(<AuthNotice value="sin-confirmar" accept="sin-confirmar" />);
    expect(screen.getByRole("status")).toHaveTextContent("Esa cuenta no estaba confirmada. Créala de nuevo.");
  });

  test("ignora un valor desconocido, uno de otra página, uno repetido o ninguno", () => {
    const { container } = render(
      <>
        <AuthNotice value="otro" accept="contrasena" />
        <AuthNotice value="sin-confirmar" accept="contrasena" />
        <AuthNotice value={["contrasena", "contrasena"]} accept="contrasena" />
        <AuthNotice accept="contrasena" />
      </>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
