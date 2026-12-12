import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { PasswordRecovery } from "./PasswordRecovery";

// Las server actions se reemplazan: aquí solo se prueba el flujo del modal.
const requestRecoveryCode = vi.hoisted(() => vi.fn<(email: string) => Promise<{ error?: string; expiresAt?: string }>>());
const verifyRecoveryCode = vi.hoisted(() => vi.fn<(email: string, code: string) => Promise<{ error?: string }>>());
vi.mock("@/app/ingresar/recovery-actions", () => ({ requestRecoveryCode, verifyRecoveryCode }));

// Texto literal: importar src/lib/password-recovery.ts arrastraría next/headers a jsdom.
const CODE_ERROR = "El código no es correcto o ya no sirve. Revísalo o pide uno nuevo.";
const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const modal = () => screen.getByRole("dialog");
const button = (name: string | RegExp) => within(modal()).getByRole("button", { name });

function setup(email = "") {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<PasswordRecovery email={email} />);
  return user;
}

async function sendEmail(user: ReturnType<typeof setup>) {
  await user.click(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
  await user.click(button("Enviar código"));
}

// Espera a que la respuesta del servidor lleve al paso del código.
async function goToCode(user: ReturnType<typeof setup>) {
  await sendEmail(user);
  await within(modal()).findByRole("heading", { name: "Escribe el código" });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  requestRecoveryCode.mockReset().mockResolvedValue({ expiresAt: inMinutes(15) });
  verifyRecoveryCode.mockReset().mockResolvedValue({ error: CODE_ERROR });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PasswordRecovery", () => {
  test("abre con el correo que se escribió en el login", async () => {
    const user = setup("ana@correo.com");
    await user.click(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    expect(modal()).toHaveAccessibleName("Recupera tu contraseña");
    expect(within(modal()).getByLabelText("Correo electrónico")).toHaveValue("ana@correo.com");
  });

  test("envía el código y pasa al paso del código", async () => {
    const user = setup("ana@correo.com");
    await goToCode(user);
    expect(requestRecoveryCode).toHaveBeenCalledWith("ana@correo.com");
    expect(modal()).toHaveAccessibleName("Escribe el código");
    expect(modal()).toHaveTextContent("Si hay una cuenta con ana@correo.com, te enviamos un código de 6 dígitos.");
    expect(within(modal()).getByRole("timer")).toBeInTheDocument();
    expect(within(modal()).getAllByRole("textbox")).toHaveLength(6);
  });

  test("correo inválido: muestra el error y sigue en el paso del correo", async () => {
    requestRecoveryCode.mockResolvedValue({ error: "El correo no es válido. Debe tener el formato nombre@dominio.com." });
    const user = setup("ana");
    await sendEmail(user);
    expect(await within(modal()).findByText(/El correo no es válido\./)).toBeInTheDocument();
    expect(modal()).toHaveAccessibleName("Recupera tu contraseña");
  });

  test("no deja pedir otro código antes de 60 s", async () => {
    const user = setup("ana@correo.com");
    await goToCode(user);
    expect(button(/^Pide un código nuevo en \d:\d\d$/)).toBeDisabled();

    await act(async () => {
      vi.advanceTimersByTime(61_000);
    });
    expect(button("Pide un código nuevo")).toBeEnabled();
    await user.click(button("Pide un código nuevo"));
    expect(requestRecoveryCode).toHaveBeenCalledTimes(2);
    expect(await within(modal()).findByRole("button", { name: /^Pide un código nuevo en \d:\d\d$/ })).toBeDisabled();
  });

  test("código incorrecto: muestra el error de la acción", async () => {
    const user = setup("ana@correo.com");
    await goToCode(user);
    await user.keyboard("123456");
    await user.click(button("Continuar"));
    expect(await within(modal()).findByText(CODE_ERROR)).toBeInTheDocument();
    expect(verifyRecoveryCode).toHaveBeenCalledWith("ana@correo.com", "123456");
  });

  test("código vencido: no deja continuar y resalta pedir otro", async () => {
    requestRecoveryCode.mockResolvedValue({ expiresAt: inMinutes(-1) });
    const user = setup("ana@correo.com");
    await goToCode(user);
    await user.keyboard("123456");
    expect(button("Continuar")).toBeDisabled();
    expect(modal()).toHaveTextContent("El código venció.");
  });

  test("Cancelar cierra el modal", async () => {
    const user = setup("ana@correo.com");
    await user.click(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
    await user.click(button("Cancelar"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
