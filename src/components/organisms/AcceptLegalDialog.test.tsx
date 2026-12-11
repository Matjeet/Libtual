import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { AcceptLegalDialog } from "./AcceptLegalDialog";

vi.mock("@/lib/legal-actions", () => ({ acceptLegal: vi.fn() }));
vi.mock("@/lib/auth", () => ({ signOut: vi.fn() }));

const dialog = () => screen.getByRole("dialog", { hidden: true }) as HTMLDialogElement;

describe("AcceptLegalDialog", () => {
  test("se abre al montar y nombra solo el documento que cambió", () => {
    render(<AcceptLegalDialog docs={{ terms: false, privacy: true }} />);
    expect(dialog()).toHaveAttribute("open");
    expect(screen.getByRole("heading", { name: "Actualizamos la política de privacidad" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/términos y condiciones/)).not.toBeInTheDocument();
  });

  test("con los dos documentos nombra los dos", () => {
    render(<AcceptLegalDialog docs={{ terms: true, privacy: true }} />);
    expect(
      screen.getByRole("heading", { name: "Actualizamos los términos y condiciones y la política de privacidad" }),
    ).toBeInTheDocument();
  });

  test("con solo los términos los nombra a ellos", () => {
    render(<AcceptLegalDialog docs={{ terms: true, privacy: false }} />);
    expect(screen.getByRole("heading", { name: "Actualizamos los términos y condiciones" })).toBeInTheDocument();
  });

  test("Escape no lo cierra: hay que aceptar o cerrar sesión", () => {
    render(<AcceptLegalDialog docs={{ terms: true, privacy: true }} />);
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog(), cancel);
    expect(cancel.defaultPrevented).toBe(true);
    // closedby="none": Chrome 134+ y Firefox ni siquiera lanzan el cierre con Escape.
    expect(dialog()).toHaveAttribute("closedby", "none");
    expect(dialog()).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeInTheDocument();
  });

  test("si el navegador lo cierra igual (Escape repetido o el gesto atrás de Android), se vuelve a abrir", () => {
    render(<AcceptLegalDialog docs={{ terms: true, privacy: true }} />);
    dialog().close();
    expect(dialog()).toHaveAttribute("open");
  });
});
