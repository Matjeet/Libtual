import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { AcceptLegalState } from "@/app/aceptar-documentos/actions";
import { AcceptLegalForm } from "./AcceptLegalForm";

// La server action se reemplaza: aquí solo se prueba el comportamiento del formulario.
const acceptLegal = vi.hoisted(() => vi.fn<(prev: AcceptLegalState, formData: FormData) => Promise<AcceptLegalState>>());
vi.mock("@/app/aceptar-documentos/actions", () => ({ acceptLegal }));

const submit = () => screen.getByRole("button", { name: "Aceptar y continuar" });

beforeEach(() => {
  acceptLegal.mockReset().mockResolvedValue({});
});

describe("AcceptLegalForm", () => {
  test("solo se puede enviar con las dos casillas marcadas, y envía las dos", async () => {
    const user = userEvent.setup();
    render(<AcceptLegalForm />);
    expect(submit()).toBeDisabled();

    await user.click(screen.getByLabelText(/términos y condiciones/));
    expect(submit()).toBeDisabled();
    await user.click(screen.getByLabelText(/política de privacidad/));
    await user.click(submit());

    const formData = acceptLegal.mock.calls[0][1];
    expect(formData.get("terms")).toBe("on");
    expect(formData.get("privacy")).toBe("on");
  });

  test("al salir de una casilla sin marcarla muestra su error", async () => {
    const user = userEvent.setup();
    render(<AcceptLegalForm />);
    await user.click(screen.getByLabelText(/términos y condiciones/));
    await user.click(screen.getByLabelText(/términos y condiciones/));
    await user.tab();
    expect(document.getElementById("terms-error")!.textContent).not.toBe("");
  });

  test("los enlaces abren cada documento", () => {
    render(<AcceptLegalForm />);
    expect(screen.getByRole("link", { name: "términos y condiciones" })).toHaveAttribute("href", "/terminos");
    expect(screen.getByRole("link", { name: "política de privacidad" })).toHaveAttribute("href", "/privacidad");
  });
});
