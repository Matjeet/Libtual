import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { DeleteAccountResult, SendDeleteCodeResult } from "@/lib/profile";
import { DeleteAccount } from "./DeleteAccount";

// Las server actions se reemplazan: aquí solo se prueba el flujo del modal.
const deleteAccount = vi.hoisted(() => vi.fn<(password: string) => Promise<DeleteAccountResult>>());
const deleteAccountWithCode = vi.hoisted(() => vi.fn<(code: string) => Promise<DeleteAccountResult>>());
const sendDeleteCode = vi.hoisted(() => vi.fn<() => Promise<SendDeleteCodeResult>>());
vi.mock("@/lib/profile", () => ({ deleteAccount, deleteAccountWithCode, sendDeleteCode }));
const signOut = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/lib/auth", () => ({ signOut }));

const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const modal = () => screen.getByRole("dialog");
const button = (name: string) => within(modal()).getByRole("button", { name });

async function goToPassword(user: UserEvent) {
  await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
  await user.click(button("Continuar"));
}

beforeEach(() => {
  deleteAccount.mockReset();
  deleteAccountWithCode.mockReset();
  sendDeleteCode.mockReset().mockResolvedValue({ sent: true, expiresAt: inMinutes(15) });
  signOut.mockClear();
});

describe("DeleteAccount", () => {
  test("primero advierte que la acción es irreversible, con Cancelar como opción principal", async () => {
    const user = userEvent.setup();
    render(<DeleteAccount />);
    await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));

    expect(modal()).toHaveAccessibleName("¿Eliminar tu cuenta?");
    expect(modal()).toHaveTextContent("Esta acción es irreversible");
    expect(modal()).toHaveTextContent("todos sus datos se perderán definitivamente");
    expect(button("Cancelar")).toHaveFocus();
    expect(button("Cancelar").className).toContain("bg-primary");
    expect(button("Continuar").className).toContain("bg-transparent");
  });

  test("Cancelar cierra sin pedir la contraseña", async () => {
    const user = userEvent.setup();
    render(<DeleteAccount />);
    await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
    await user.click(button("Cancelar"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  test("Continuar pide la contraseña y el botón rojo se habilita al escribir algo", async () => {
    const user = userEvent.setup();
    render(<DeleteAccount />);
    await goToPassword(user);

    expect(modal()).toHaveAccessibleName("Confirma con tu contraseña");
    const password = within(modal()).getByLabelText("Contraseña");
    expect(password).toHaveAttribute("type", "password");
    expect(password).toHaveFocus();
    expect(button("Eliminar cuenta")).toBeDisabled();
    expect(button("Eliminar cuenta").className).toContain("bg-destructive");

    await user.type(password, "x");
    expect(button("Eliminar cuenta")).toBeEnabled();
  });

  test("con la contraseña incorrecta muestra el error y no elimina", async () => {
    deleteAccount.mockResolvedValue({ error: "La contraseña no es correcta." });
    const user = userEvent.setup();
    render(<DeleteAccount />);
    await goToPassword(user);
    await user.type(within(modal()).getByLabelText("Contraseña"), "otra");
    await user.click(button("Eliminar cuenta"));

    expect(deleteAccount).toHaveBeenCalledWith("otra");
    expect(signOut).not.toHaveBeenCalled();
    expect(await within(modal()).findByText("La contraseña no es correcta.")).toBeInTheDocument();
    expect(modal()).toHaveAccessibleName("Confirma con tu contraseña");
  });

  test("con la contraseña correcta se despide y luego lleva a la página inicial", async () => {
    deleteAccount.mockResolvedValue({ deleted: true });
    const user = userEvent.setup();
    render(<DeleteAccount />);
    await goToPassword(user);
    await user.type(within(modal()).getByLabelText("Contraseña"), "Clave#2026");
    await user.click(button("Eliminar cuenta"));

    expect(await screen.findByRole("heading", { name: "Lamentamos que te vayas" })).toBeInTheDocument();
    expect(modal()).toHaveTextContent("Esperamos que pronto vuelvas a Libtual.");
    expect(signOut).not.toHaveBeenCalled();

    // signOut cierra la sesión y redirige a "/".
    await user.click(button("Ir al inicio"));
    expect(signOut).toHaveBeenCalled();
  });

  describe("sin contraseña (ingresó con Google)", () => {
    const digits = () => within(modal()).getAllByLabelText(/Dígito \d de 6/);

    test("Continuar envía un código al correo y pide escribirlo en vez de la contraseña", async () => {
      const user = userEvent.setup();
      render(<DeleteAccount withPassword={false} />);
      await goToPassword(user);

      expect(sendDeleteCode).toHaveBeenCalledTimes(1);
      expect(await within(modal()).findByRole("heading", { name: "Confirma con un código" })).toBeInTheDocument();
      expect(within(modal()).queryByLabelText("Contraseña")).not.toBeInTheDocument();
      expect(digits()).toHaveLength(6);
      expect(button("Eliminar cuenta")).toBeDisabled();
    });

    test("con el código incorrecto muestra el error; con el correcto se despide", async () => {
      deleteAccountWithCode.mockResolvedValueOnce({ error: "El código no es correcto." }).mockResolvedValueOnce({ deleted: true });
      const user = userEvent.setup();
      render(<DeleteAccount withPassword={false} />);
      await goToPassword(user);
      await within(modal()).findByRole("heading", { name: "Confirma con un código" });

      await user.click(digits()[0]);
      await user.paste("111111");
      await user.click(button("Eliminar cuenta"));
      expect(await within(modal()).findByText("El código no es correcto.")).toBeInTheDocument();
      expect(deleteAccountWithCode).toHaveBeenCalledWith("111111");

      await user.click(digits()[0]);
      await user.paste("123456");
      await user.click(button("Eliminar cuenta"));
      expect(await screen.findByRole("heading", { name: "Lamentamos que te vayas" })).toBeInTheDocument();
    });

    test("se puede pedir otro código", async () => {
      const user = userEvent.setup();
      render(<DeleteAccount withPassword={false} />);
      await goToPassword(user);
      await user.click(await within(modal()).findByRole("button", { name: "Pide un código nuevo" }));
      expect(sendDeleteCode).toHaveBeenCalledTimes(2);
      expect(await within(modal()).findByText("Te enviamos un código nuevo.")).toBeInTheDocument();
    });

    test("muestra cuánto falta para que venza el código, igual que al confirmar el correo", async () => {
      const user = userEvent.setup();
      render(<DeleteAccount withPassword={false} />);
      await goToPassword(user);

      const timer = await within(modal()).findByRole("timer");
      expect(timer).toHaveTextContent(/^1[45]:\d\d$/);
      expect(document.getElementById("delete-code-timer")).toHaveTextContent("El código vence en");
      expect(document.getElementById("delete-code-timer")).not.toHaveClass("text-danger");
    });

    test("con el código vencido no deja eliminar y resalta pedir uno nuevo", async () => {
      sendDeleteCode.mockResolvedValue({ sent: true, expiresAt: inMinutes(-1) });
      const user = userEvent.setup();
      render(<DeleteAccount withPassword={false} />);
      await goToPassword(user);

      expect(await within(modal()).findByRole("alert")).toHaveTextContent("El código venció. Pide uno nuevo.");
      await user.click(digits()[0]);
      await user.paste("123456");
      expect(button("Eliminar cuenta")).toBeDisabled();
      expect(button("Pide un código nuevo").className).toContain("bg-secondary");
    });

    test("si no se pudo enviar el código no muestra contador", async () => {
      sendDeleteCode.mockResolvedValue({ error: "No pudimos enviar el código. Intenta de nuevo en un momento." });
      const user = userEvent.setup();
      render(<DeleteAccount withPassword={false} />);
      await goToPassword(user);

      expect(await within(modal()).findByText("No pudimos enviar el código. Intenta de nuevo en un momento.")).toBeInTheDocument();
      expect(within(modal()).queryByRole("timer")).not.toBeInTheDocument();
    });
  });
});
