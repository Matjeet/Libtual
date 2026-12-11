import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { AcceptLegalState } from "@/lib/legal-actions";
import { AcceptLegalForm } from "./AcceptLegalForm";

// La server action se reemplaza: aquí solo se prueba el comportamiento del formulario.
const acceptLegal = vi.hoisted(() =>
  vi.fn<(docs: unknown, prev: AcceptLegalState, formData: FormData) => Promise<AcceptLegalState>>(),
);
vi.mock("@/lib/legal-actions", () => ({ acceptLegal }));
const signOut = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/lib/auth", () => ({ signOut }));

const submit = () => screen.getByRole("button", { name: "Aceptar y continuar" });
const terms = () => screen.queryByLabelText(/términos y condiciones/);
const privacy = () => screen.queryByLabelText(/política de privacidad/);

beforeEach(() => {
  acceptLegal.mockReset().mockResolvedValue({});
  signOut.mockClear();
});

describe("AcceptLegalForm", () => {
  test("solo muestra la casilla del documento que cambió y se envía al marcarla", async () => {
    const user = userEvent.setup();
    render(<AcceptLegalForm docs={{ terms: false, privacy: true }} />);
    expect(terms()).not.toBeInTheDocument();
    expect(submit()).toBeDisabled();

    await user.click(privacy()!);
    await user.click(submit());

    const [docs, , formData] = acceptLegal.mock.calls[0];
    expect(docs).toEqual({ terms: false, privacy: true });
    expect(formData.get("privacy")).toBe("on");
  });

  test("con los dos documentos solo se habilita al marcar las dos casillas", async () => {
    const user = userEvent.setup();
    render(<AcceptLegalForm docs={{ terms: true, privacy: true }} />);
    await user.click(terms()!);
    expect(submit()).toBeDisabled();
    await user.click(privacy()!);
    expect(submit()).toBeEnabled();
  });

  test("Cerrar sesión va en la misma fila de botones y cierra la sesión sin aceptar nada", async () => {
    const user = userEvent.setup();
    render(<AcceptLegalForm docs={{ terms: true, privacy: true }} />);
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(signOut).toHaveBeenCalled();
    expect(acceptLegal).not.toHaveBeenCalled();
  });

  test("al salir de una casilla sin marcarla muestra su error", async () => {
    const user = userEvent.setup();
    render(<AcceptLegalForm docs={{ terms: true, privacy: false }} />);
    await user.click(terms()!);
    await user.click(terms()!);
    await user.tab();
    expect(document.getElementById("terms-error")!.textContent).not.toBe("");
  });
});
