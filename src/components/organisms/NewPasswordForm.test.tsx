import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { NewPasswordState } from "@/app/nueva-contrasena/actions";
import { NewPasswordForm } from "./NewPasswordForm";

// La server action se reemplaza: aquí solo se prueba el comportamiento del formulario.
const setNewPassword = vi.hoisted(() => vi.fn<(prev: NewPasswordState, formData: FormData) => Promise<NewPasswordState>>());
vi.mock("@/app/nueva-contrasena/actions", () => ({ setNewPassword }));

const password = () => screen.getByLabelText("Contraseña nueva");
const confirm = () => screen.getByLabelText("Confirma la contraseña");
const submit = () => screen.getByRole("button", { name: "Cambiar contraseña" });

beforeEach(() => {
  setNewPassword.mockReset().mockResolvedValue({});
});

describe("NewPasswordForm", () => {
  test("con onCancel muestra Cancelar y lo llama; sin él no aparece", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const { unmount } = render(<NewPasswordForm onCancel={onCancel} />);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(setNewPassword).not.toHaveBeenCalled();
    unmount();
    render(<NewPasswordForm />);
    expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
  });

  test("muestra los requisitos al enfocar la contraseña nueva", async () => {
    const user = userEvent.setup();
    render(<NewPasswordForm />);
    expect(screen.queryByRole("list", { name: "Requisitos de la contraseña" })).not.toBeInTheDocument();
    await user.click(password());
    expect(screen.getByRole("list", { name: "Requisitos de la contraseña" })).toBeInTheDocument();
  });

  test("las dos usan autocompletado de contraseña nueva", () => {
    render(<NewPasswordForm />);
    expect(password()).toHaveAttribute("autocomplete", "new-password");
    expect(confirm()).toHaveAttribute("autocomplete", "new-password");
  });

  test("muestra que no coinciden al salir de la confirmación", async () => {
    const user = userEvent.setup();
    render(<NewPasswordForm />);
    await user.type(password(), "Clave#2026");
    await user.type(confirm(), "Clave#2025");
    expect(screen.queryByText("Las contraseñas no coinciden.")).not.toBeInTheDocument();
    await user.tab();
    expect(screen.getByText("Las contraseñas no coinciden.")).toBeInTheDocument();
  });

  test("el botón se habilita solo con una contraseña válida y confirmada", async () => {
    const user = userEvent.setup();
    render(<NewPasswordForm />);
    expect(submit()).toBeDisabled();
    await user.type(password(), "clave");
    await user.type(confirm(), "clave");
    expect(submit()).toBeDisabled();
    await user.clear(password());
    await user.type(password(), "Clave#2026");
    expect(submit()).toBeDisabled();
    await user.clear(confirm());
    await user.type(confirm(), "Clave#2026");
    expect(submit()).toBeEnabled();
  });

  test("envía las dos contraseñas al servidor y muestra su error", async () => {
    setNewPassword.mockResolvedValue({ error: "No pudimos cambiar tu contraseña. Intenta de nuevo." });
    const user = userEvent.setup();
    render(<NewPasswordForm />);
    await user.type(password(), "Clave#2026");
    await user.type(confirm(), "Clave#2026");
    await user.click(submit());
    const data = setNewPassword.mock.calls[0][1];
    expect(data.get("password")).toBe("Clave#2026");
    expect(data.get("confirm")).toBe("Clave#2026");
    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cambiar tu contraseña.");
  });
});
