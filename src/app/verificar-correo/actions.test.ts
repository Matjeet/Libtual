// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { resendCode, verifyEmail } from "./actions";

const USER = "9b2f8a4e-1c3d-4e5f-8a9b-0c1d2e3f4a5b";

const verification = vi.hoisted(() => ({
  checkCode: vi.fn(),
  clearPendingUser: vi.fn(),
  codeExpiresAt: vi.fn(),
  deleteCode: vi.fn(),
  getPendingUser: vi.fn(),
  issueAndSendCode: vi.fn(),
  resendWait: vi.fn(),
}));
vi.mock("@/lib/email-verification", () => verification);

const auth = vi.hoisted(() => ({
  updateUserById: vi.fn(),
  generateLink: vi.fn(),
  getUserById: vi.fn(),
  verifyOtp: vi.fn(),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    auth: { admin: { updateUserById: auth.updateUserById, generateLink: auth.generateLink, getUserById: auth.getUserById } },
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { verifyOtp: auth.verifyOtp } }) }));

const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect }));

function form(code: string) {
  const data = new FormData();
  data.set("code", code);
  return data;
}

beforeEach(() => {
  Object.values(verification).forEach((fn) => fn.mockReset());
  Object.values(auth).forEach((fn) => fn.mockReset());
  redirect.mockClear();
  verification.getPendingUser.mockResolvedValue(USER);
  verification.checkCode.mockResolvedValue("ok");
  verification.resendWait.mockResolvedValue(0);
  verification.issueAndSendCode.mockResolvedValue(true);
  verification.codeExpiresAt.mockResolvedValue("2026-12-06T12:15:00.000Z");
  auth.updateUserById.mockResolvedValue({ data: { user: { email: "ana@correo.com" } }, error: null });
  auth.generateLink.mockResolvedValue({ data: { properties: { hashed_token: "hash" } }, error: null });
  auth.getUserById.mockResolvedValue({ data: { user: { email: "ana@correo.com" } }, error: null });
  auth.verifyOtp.mockResolvedValue({ error: null });
});

describe("verifyEmail (server action)", () => {
  test("código correcto: confirma el correo, borra el código, inicia sesión y lleva a /inicio", async () => {
    await expect(verifyEmail({}, form(" 123456 "))).rejects.toThrow("NEXT_REDIRECT:/inicio");

    expect(verification.checkCode).toHaveBeenCalledWith(expect.anything(), USER, "123456", "verify");
    expect(auth.updateUserById).toHaveBeenCalledWith(USER, { email_confirm: true });
    expect(verification.deleteCode).toHaveBeenCalledWith(expect.anything(), USER);
    expect(verification.clearPendingUser).toHaveBeenCalled();
    expect(auth.generateLink).toHaveBeenCalledWith({ type: "magiclink", email: "ana@correo.com" });
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "hash", type: "email" });
  });

  test("si no se puede iniciar la sesión, el correo queda confirmado y lleva a ingresar", async () => {
    auth.verifyOtp.mockResolvedValue({ error: { message: "boom" } });
    await expect(verifyEmail({}, form("123456"))).rejects.toThrow("NEXT_REDIRECT:/ingresar");
    expect(verification.deleteCode).toHaveBeenCalled();
  });

  test("rechaza lo que no son 6 dígitos sin revisar la base de datos", async () => {
    expect(await verifyEmail({}, form("12a456"))).toEqual({ error: "Escribe los 6 dígitos del código." });
    expect(verification.checkCode).not.toHaveBeenCalled();
  });

  test("sin la cookie de verificación lleva a ingresar", async () => {
    verification.getPendingUser.mockResolvedValue(null);
    await expect(verifyEmail({}, form("123456"))).rejects.toThrow("NEXT_REDIRECT:/ingresar");
    expect(verification.checkCode).not.toHaveBeenCalled();
  });

  test.each([
    ["wrong", "El código no es correcto."],
    ["expired", "El código venció. Pide uno nuevo."],
    ["locked", "Hiciste demasiados intentos. Pide un código nuevo."],
    ["missing", "No tienes un código activo. Pide uno nuevo."],
    ["error", "No pudimos revisar el código. Intenta de nuevo."],
  ])("código %s: avisa y no confirma el correo", async (result, error) => {
    verification.checkCode.mockResolvedValue(result);
    expect(await verifyEmail({}, form("123456"))).toEqual({ error });
    expect(auth.updateUserById).not.toHaveBeenCalled();
    expect(verification.deleteCode).not.toHaveBeenCalled();
  });

  test("si falla la confirmación, conserva el código para reintentar", async () => {
    auth.updateUserById.mockResolvedValue({ data: { user: null }, error: { message: "boom" } });
    expect(await verifyEmail({}, form("123456"))).toEqual({ error: "No pudimos confirmar tu correo. Intenta de nuevo." });
    expect(verification.deleteCode).not.toHaveBeenCalled();
  });
});

describe("resendCode (server action)", () => {
  test("envía un código nuevo al correo del usuario y devuelve su vencimiento", async () => {
    expect(await resendCode()).toEqual({ message: "Te enviamos un código nuevo.", expiresAt: "2026-12-06T12:15:00.000Z" });
    expect(verification.issueAndSendCode).toHaveBeenCalledWith(expect.anything(), USER, "ana@correo.com", "verify");
  });

  test("antes de un minuto pide esperar", async () => {
    verification.resendWait.mockResolvedValue(42);
    expect(await resendCode()).toEqual({ error: "Espera 42 segundos para pedir otro código." });
    expect(verification.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("si el correo no sale, avisa", async () => {
    verification.issueAndSendCode.mockResolvedValue(false);
    expect(await resendCode()).toEqual({ error: "No pudimos enviar el código. Intenta de nuevo." });
  });

  test("sin la cookie de verificación lleva a ingresar", async () => {
    verification.getPendingUser.mockResolvedValue(null);
    await expect(resendCode()).rejects.toThrow("NEXT_REDIRECT:/ingresar");
  });
});
