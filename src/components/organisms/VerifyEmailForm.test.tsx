import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { ResendState, VerifyState } from "@/app/verificar-correo/actions";
import { VerifyEmailForm } from "./VerifyEmailForm";

// Las server actions se reemplazan: aquí solo se prueba el comportamiento del formulario.
const actions = vi.hoisted(() => ({
  verifyEmail: vi.fn<(prev: VerifyState, formData: FormData) => Promise<VerifyState>>(),
  resendCode: vi.fn<() => Promise<ResendState>>(),
}));
vi.mock("@/app/verificar-correo/actions", () => actions);

const NOW = new Date("2026-12-06T12:00:00Z").getTime();
const inMinutes = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString();

const box = (n: number) => screen.getByLabelText(`Dígito ${n} de 6`);
const boxes = () => [1, 2, 3, 4, 5, 6].map((n) => (box(n) as HTMLInputElement).value).join("");
const submit = () => screen.getByRole("button", { name: /Confirma/ });
const resend = () => screen.getByRole("button", { name: "Pide un código nuevo" });
const timer = () => document.getElementById("code-timer")!;

function setup(expiresAt: string | null = inMinutes(15)) {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<VerifyEmailForm email="ana@correo.com" expiresAt={expiresAt} />);
  return user;
}
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, shouldAdvanceTime: true });
  actions.verifyEmail.mockReset().mockResolvedValue({});
  actions.resendCode.mockReset().mockResolvedValue({});
});
afterEach(() => vi.useRealTimers());

describe("VerifyEmailForm", () => {
  test("muestra el correo y seis casillas", () => {
    setup();
    expect(screen.getByText("ana@correo.com")).toBeInTheDocument();
    expect(screen.getAllByLabelText(/Dígito \d de 6/)).toHaveLength(6);
  });

  test("cada dígito pasa a la siguiente casilla; con los 6 se habilita el botón", async () => {
    const user = setup();
    expect(submit()).toBeDisabled();

    await user.click(box(1));
    await user.keyboard("12a3");
    expect(boxes()).toBe("123");
    expect(box(4)).toHaveFocus();
    expect(submit()).toBeDisabled();

    await user.keyboard("456");
    expect(boxes()).toBe("123456");
    expect(submit()).toBeEnabled();
  });

  test("al pegar el código completo llena todas las casillas", async () => {
    const user = setup();
    await user.click(box(1));
    await user.paste("123 456");
    expect(boxes()).toBe("123456");
  });

  test("borrar en una casilla vacía vuelve a la anterior y la borra", async () => {
    const user = setup();
    await user.click(box(1));
    await user.keyboard("12");
    expect(box(3)).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(boxes()).toBe("1");
    expect(box(2)).toHaveFocus();
  });

  test("envía el código y muestra el error del servidor hasta que se edita", async () => {
    actions.verifyEmail.mockResolvedValue({ error: "El código no es correcto." });
    const user = setup();
    await user.click(box(1));
    await user.paste("123456");
    await user.click(submit());

    expect(actions.verifyEmail.mock.calls[0][1].get("code")).toBe("123456");
    expect(await screen.findByText("El código no es correcto.")).toBeInTheDocument();

    await user.click(box(6));
    await user.keyboard("7");
    expect(screen.queryByText("El código no es correcto.")).not.toBeInTheDocument();
  });

  test("cuenta hacia atrás y se pone en rojo en los últimos 2 minutos", async () => {
    setup();
    expect(timer()).toHaveTextContent("El código vence en 15:00");
    expect(timer()).not.toHaveClass("text-danger");

    await wait(13 * 60_000 - 1000);
    expect(timer()).toHaveTextContent("2:01");
    expect(timer()).not.toHaveClass("text-danger");

    await wait(1000);
    expect(timer()).toHaveTextContent("2:00");
    expect(timer()).toHaveClass("text-danger");
  });

  test("al llegar a 0 avisa, bloquea la confirmación y resalta pedir otro código", async () => {
    const user = setup(inMinutes(1));
    await user.click(box(1));
    await user.paste("123456");
    expect(resend().className).not.toContain("bg-secondary");

    await wait(60_000);
    expect(timer()).toHaveTextContent("El código venció. Pide uno nuevo.");
    expect(submit()).toBeDisabled();
    expect(resend().className).toContain("bg-secondary");
  });

  test("pedir otro código reinicia el contador", async () => {
    actions.resendCode.mockResolvedValue({ message: "Te enviamos un código nuevo.", expiresAt: inMinutes(16) });
    const user = setup(inMinutes(1));
    await wait(60_000);
    expect(timer()).toHaveTextContent("venció");

    await user.click(resend());
    expect(await screen.findByText("Te enviamos un código nuevo.")).toBeInTheDocument();
    expect(timer()).toHaveTextContent("El código vence en 15:00");
    expect(resend().className).not.toContain("bg-secondary");
  });

  test("sin código vigente aparece como vencido", () => {
    setup(null);
    expect(timer()).toHaveTextContent("El código venció. Pide uno nuevo.");
  });
});
