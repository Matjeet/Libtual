import { act, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ChangePassword } from "./ChangePassword";

// Las server actions y el formulario se reemplazan: aquí solo se prueba el flujo del modal.
const sendChangeCode = vi.hoisted(() => vi.fn<() => Promise<{ sent?: true; wait?: number; error?: string; expiresAt?: string }>>());
const verifyChangeCode = vi.hoisted(() => vi.fn<(code: string) => Promise<{ ok?: true; error?: string }>>());
vi.mock("@/lib/password-change", () => ({ sendChangeCode, verifyChangeCode }));
vi.mock("@/components/organisms/NewPasswordForm", () => ({
  NewPasswordForm: ({ onCancel }: { onCancel?: () => void }) => (
    <div>
      <label htmlFor="np">Contraseña nueva</label>
      <input id="np" />
      <button type="button" onClick={onCancel}>
        Cancelar
      </button>
    </div>
  ),
}));

const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const modal = () => screen.getByRole("dialog");
const button = (name: string) => within(modal()).getByRole("button", { name });

async function openModal(user: UserEvent) {
  await user.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
  await screen.findByText(/Te enviamos un código de 6 dígitos/);
}

async function typeCode(user: UserEvent, code: string) {
  await user.type(within(modal()).getAllByRole("textbox")[0], code);
}

beforeEach(() => {
  sendChangeCode.mockReset().mockResolvedValue({ sent: true, expiresAt: inMinutes(15) });
  verifyChangeCode.mockReset().mockResolvedValue({ ok: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ChangePassword", () => {
  test("al pulsar el botón envía el código al correo del perfil y pide escribirlo", async () => {
    const user = userEvent.setup();
    render(<ChangePassword email="ana@correo.com" />);
    await openModal(user);
    expect(sendChangeCode).toHaveBeenCalledOnce();
    expect(modal()).toHaveAccessibleName("Cambia tu contraseña");
    expect(modal()).toHaveTextContent("ana@correo.com");
    expect(within(modal()).getByText(/vence en/)).toBeInTheDocument();
  });

  test("muestra el error de enviar el código, sin decir que se envió y sin dejar continuar", async () => {
    sendChangeCode.mockResolvedValue({ error: "Ya pediste muchos códigos hoy. Intenta de nuevo mañana." });
    const user = userEvent.setup();
    render(<ChangePassword email="ana@correo.com" />);
    await user.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
    expect(await within(modal()).findByText("Ya pediste muchos códigos hoy. Intenta de nuevo mañana.")).toBeInTheDocument();
    expect(modal()).not.toHaveTextContent("Te enviamos");
    await typeCode(user, "123456");
    expect(button("Continuar")).toBeDisabled();
  });

  test("al reabrir antes de los 60 s usa el código vigente: sin error y con la cuenta regresiva", async () => {
    sendChangeCode.mockResolvedValue({ wait: 42, expiresAt: inMinutes(14) });
    const user = userEvent.setup();
    render(<ChangePassword email="ana@correo.com" />);
    await openModal(user);
    expect(within(modal()).getByRole("button", { name: /Pide un código nuevo en 0:4\d/ })).toBeDisabled();
    expect(document.getElementById("change-code-error")).toHaveTextContent("");
  });

  test("al pasar al formulario enfoca la contraseña nueva", async () => {
    const user = userEvent.setup();
    render(<ChangePassword email="ana@correo.com" />);
    await openModal(user);
    await typeCode(user, "123456");
    await user.click(button("Continuar"));
    expect(await within(modal()).findByLabelText("Contraseña nueva")).toHaveFocus();
  });

  test("con el código correcto muestra el formulario de la contraseña nueva", async () => {
    const user = userEvent.setup();
    render(<ChangePassword email="ana@correo.com" />);
    await openModal(user);
    await typeCode(user, "123456");
    await user.click(button("Continuar"));
    expect(verifyChangeCode).toHaveBeenCalledWith("123456");
    expect(await within(modal()).findByLabelText("Contraseña nueva")).toBeInTheDocument();
  });

  test("muestra el error del código y sigue en ese paso", async () => {
    verifyChangeCode.mockResolvedValue({ error: "El código no es correcto." });
    const user = userEvent.setup();
    render(<ChangePassword email="ana@correo.com" />);
    await openModal(user);
    await typeCode(user, "123456");
    await user.click(button("Continuar"));
    expect(await within(modal()).findByText("El código no es correcto.")).toBeInTheDocument();
    expect(within(modal()).queryByLabelText("Contraseña nueva")).not.toBeInTheDocument();
  });

  test("pedir un código nuevo espera 60 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ChangePassword email="ana@correo.com" />);
    await openModal(user);
    expect(within(modal()).getByRole("button", { name: /Pide un código nuevo en 1:00/ })).toBeDisabled();
    await act(async () => {
      vi.advanceTimersByTime(61_000);
    });
    await user.click(button("Pide un código nuevo"));
    expect(sendChangeCode).toHaveBeenCalledTimes(2);
    expect(await within(modal()).findByText("Te enviamos un código nuevo.")).toBeInTheDocument();
  });

  test("Cancelar en el formulario cierra el modal, y al reabrirlo empieza en el código", async () => {
    const user = userEvent.setup();
    render(<ChangePassword email="ana@correo.com" />);
    await openModal(user);
    await typeCode(user, "123456");
    await user.click(button("Continuar"));
    await user.click(await within(modal()).findByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // Lo escrito en el formulario no queda en el DOM del modal cerrado.
    expect(screen.queryByLabelText("Contraseña nueva")).not.toBeInTheDocument();

    await openModal(user);
    expect(within(modal()).queryByLabelText("Contraseña nueva")).not.toBeInTheDocument();
    expect(within(modal()).getAllByRole("textbox")[0]).toHaveValue("");
  });
});
