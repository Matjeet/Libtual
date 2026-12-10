// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { setNewPassword } from "./actions";

const calls = vi.hoisted(() => [] as string[]);
const recovery = vi.hoisted(() => ({
  clearRecoveryCookie: vi.fn(),
  getRecoveryToken: vi.fn(),
  recoveryUserFromToken: vi.fn(),
  revokeSessions: vi.fn(),
}));
vi.mock("@/lib/password-recovery", () => recovery);
const deleteCode = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email-verification", () => ({ deleteCode }));
const updateUserById = vi.hoisted(() => vi.fn());
const admin = vi.hoisted(() => ({ auth: { admin: { updateUserById } } }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => admin }));
const signInWithPassword = vi.hoisted(() => vi.fn());
const session = vi.hoisted(() => ({ userId: undefined as string | undefined }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { signInWithPassword, getClaims: async () => ({ data: session.userId ? { claims: { sub: session.userId } } : null }) },
  }),
}));
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect }));

const PASSWORD = "Clave#2026";
const USER = { userId: "u1", email: "ana@correo.com" };

function form(password: string, confirm = password) {
  const data = new FormData();
  data.set("password", password);
  data.set("confirm", confirm);
  return data;
}

// Registra el orden de las llamadas para comprobar la secuencia del cambio.
const track = (name: string, result?: unknown) => async () => {
  calls.push(name);
  return result;
};

const PERMISSION_GONE = { error: "El código ya no sirve. Cierra esta ventana y pide uno nuevo." };

beforeEach(() => {
  session.userId = undefined;
  calls.length = 0;
  redirect.mockClear();
  recovery.getRecoveryToken.mockReset().mockResolvedValue("token");
  recovery.recoveryUserFromToken.mockReset().mockResolvedValue(USER);
  recovery.clearRecoveryCookie.mockReset().mockImplementation(track("clearRecoveryCookie"));
  recovery.revokeSessions.mockReset().mockImplementation(track("revokeSessions", true));
  deleteCode.mockReset().mockImplementation(track("deleteCode"));
  updateUserById.mockReset().mockImplementation(track("updateUserById", { data: {}, error: null }));
  signInWithPassword.mockReset().mockImplementation(track("signInWithPassword", { error: null }));
});

describe("setNewPassword (server action)", () => {
  test("con sesión y sin permiso (venció o lo reemplazó otro código): lo dice en vez de redirigir", async () => {
    session.userId = "u1";
    recovery.getRecoveryToken.mockResolvedValue(null);
    expect(await setNewPassword({}, form(PASSWORD))).toEqual(PERMISSION_GONE);
    recovery.getRecoveryToken.mockResolvedValue("token");
    recovery.recoveryUserFromToken.mockResolvedValue(null);
    expect(await setNewPassword({}, form(PASSWORD))).toEqual(PERMISSION_GONE);
    expect(updateUserById).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  test("con sesión de otra cuenta: no cambia la contraseña de la cuenta del permiso y borra la cookie", async () => {
    session.userId = "otra";
    expect(await setNewPassword({}, form(PASSWORD))).toEqual(PERMISSION_GONE);
    expect(updateUserById).not.toHaveBeenCalled();
    expect(recovery.clearRecoveryCookie).toHaveBeenCalled();
  });

  test("con la sesión de la misma cuenta: cambia la contraseña", async () => {
    session.userId = "u1";
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/inicio");
    expect(updateUserById).toHaveBeenCalledWith("u1", { password: PASSWORD });
  });

  test("sin token lleva al login", async () => {
    recovery.getRecoveryToken.mockResolvedValue(null);
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/ingresar");
    expect(updateUserById).not.toHaveBeenCalled();
  });

  test("con el token vencido lleva al login", async () => {
    recovery.recoveryUserFromToken.mockResolvedValue(null);
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/ingresar");
    expect(recovery.recoveryUserFromToken).toHaveBeenCalledWith(admin, "token");
    expect(updateUserById).not.toHaveBeenCalled();
  });

  test("con una contraseña débil devuelve el error y no la cambia", async () => {
    const state = await setNewPassword({}, form("clave"));
    expect(state.fieldErrors?.password).toMatch(/^A la contraseña le falta/);
    expect(updateUserById).not.toHaveBeenCalled();
  });

  test("con contraseñas distintas devuelve el error de la confirmación", async () => {
    const state = await setNewPassword({}, form(PASSWORD, "Clave#2025"));
    expect(state.fieldErrors).toEqual({ confirm: "Las contraseñas no coinciden." });
    expect(updateUserById).not.toHaveBeenCalled();
  });

  test("cambia la contraseña, cierra las demás sesiones, inicia sesión y lleva a /inicio", async () => {
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/inicio");
    expect(calls).toEqual(["updateUserById", "deleteCode", "clearRecoveryCookie", "revokeSessions", "signInWithPassword"]);
    expect(updateUserById).toHaveBeenCalledWith("u1", { password: PASSWORD });
    expect(deleteCode).toHaveBeenCalledWith(admin, "u1");
    expect(recovery.revokeSessions).toHaveBeenCalledWith(admin, "u1");
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "ana@correo.com", password: PASSWORD });
  });

  test("si no pudo cerrar las demás sesiones, lo registra y sigue", async () => {
    recovery.revokeSessions.mockImplementation(track("revokeSessions", false));
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/inicio");
    expect(logError).toHaveBeenCalledWith(expect.stringContaining("u1"));
    logError.mockRestore();
  });

  test("si no pudo iniciar sesión, la contraseña ya cambió: lleva al login con el aviso", async () => {
    signInWithPassword.mockImplementation(track("signInWithPassword", { error: { message: "falló" } }));
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/ingresar?aviso=contrasena");
    expect(recovery.revokeSessions).toHaveBeenCalled();
  });

  test("si no pudo cambiar la contraseña, avisa y no toca nada más", async () => {
    updateUserById.mockImplementation(track("updateUserById", { data: null, error: { message: "falló" } }));
    expect(await setNewPassword({}, form(PASSWORD))).toEqual({ error: "No pudimos cambiar tu contraseña. Intenta de nuevo." });
    expect(calls).toEqual(["updateUserById"]);
  });

  test("un segundo envío con el mismo token lleva al login", async () => {
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/inicio");
    recovery.recoveryUserFromToken.mockResolvedValue(null);
    await expect(setNewPassword({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/ingresar");
    expect(updateUserById).toHaveBeenCalledOnce();
  });
});
