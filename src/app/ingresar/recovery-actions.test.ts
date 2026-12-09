// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RECOVERY_CODE_ERROR } from "@/lib/password-recovery";
import { requestRecoveryCode, verifyRecoveryCode } from "./recovery-actions";

const recovery = vi.hoisted(() => ({
  createRecoveryToken: vi.fn(),
  findRecoveryAccount: vi.fn(),
  sendRecovery: vi.fn(),
  setRecoveryCookie: vi.fn(),
}));
vi.mock("@/lib/password-recovery", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/password-recovery")>()),
  ...recovery,
}));
const codes = vi.hoisted(() => ({ checkCode: vi.fn(), codeExpiresAt: vi.fn() }));
vi.mock("@/lib/email-verification", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email-verification")>()),
  ...codes,
}));
const deleteUser = vi.hoisted(() => vi.fn());
const admin = vi.hoisted(() => ({ auth: { admin: { deleteUser } } }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => admin }));
// after() corre la función en el acto, para poder revisar qué hizo.
vi.mock("next/server", () => ({ after: (task: () => unknown) => task() }));
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect }));

const EXPIRES = "2026-12-08T12:15:00.000Z";
const confirmed = { id: "u1", hasPassword: true, confirmed: true };

beforeEach(() => {
  Object.values(recovery).forEach((fn) => fn.mockReset());
  Object.values(codes).forEach((fn) => fn.mockReset());
  deleteUser.mockReset().mockResolvedValue({ error: null });
  redirect.mockClear();
  recovery.findRecoveryAccount.mockResolvedValue(confirmed);
  recovery.createRecoveryToken.mockResolvedValue("token");
  codes.checkCode.mockResolvedValue("ok");
  codes.codeExpiresAt.mockResolvedValue(EXPIRES);
});

describe("requestRecoveryCode", () => {
  test("correo inválido: devuelve el error y no envía nada", async () => {
    expect(await requestRecoveryCode("ana")).toEqual({ error: "El correo no es válido. Debe tener el formato nombre@dominio.com." });
    expect(recovery.sendRecovery).not.toHaveBeenCalled();
  });

  test("misma respuesta con o sin cuenta: solo el vencimiento, a 15 minutos", async () => {
    for (const account of [confirmed, { id: "u2", hasPassword: false, confirmed: true }, null]) {
      recovery.findRecoveryAccount.mockResolvedValue(account);
      const before = Date.now();
      const result = await requestRecoveryCode("ana@correo.com");
      expect(Object.keys(result)).toEqual(["expiresAt"]);
      expect(Math.abs(new Date(result.expiresAt!).getTime() - (before + 15 * 60_000))).toBeLessThan(1000);
    }
  });

  test("normaliza el correo y envía después de responder", async () => {
    await requestRecoveryCode(" Ana@Correo.com ");
    expect(recovery.sendRecovery).toHaveBeenCalledWith(admin, "ana@correo.com");
  });
});

describe("verifyRecoveryCode", () => {
  test("pide los 6 dígitos", async () => {
    expect(await verifyRecoveryCode("ana@correo.com", "12")).toEqual({ error: "Escribe los 6 dígitos del código." });
    expect(codes.checkCode).not.toHaveBeenCalled();
  });

  test("un solo mensaje de error para cualquier fallo", async () => {
    recovery.findRecoveryAccount.mockResolvedValueOnce(null);
    expect(await verifyRecoveryCode("ana@correo.com", "123456")).toEqual({ error: RECOVERY_CODE_ERROR });
    recovery.findRecoveryAccount.mockResolvedValueOnce({ id: "u2", hasPassword: false, confirmed: true });
    expect(await verifyRecoveryCode("ana@correo.com", "123456")).toEqual({ error: RECOVERY_CODE_ERROR });
    for (const result of ["wrong", "expired", "locked", "missing", "error"]) {
      codes.checkCode.mockResolvedValueOnce(result);
      expect(await verifyRecoveryCode("ana@correo.com", "123456")).toEqual({ error: RECOVERY_CODE_ERROR });
    }
    expect(redirect).not.toHaveBeenCalled();
    expect(recovery.setRecoveryCookie).not.toHaveBeenCalled();
  });

  test("revisa el código de recuperación de la cuenta con el correo normalizado", async () => {
    await verifyRecoveryCode(" Ana@Correo.com ", "123456").catch(() => {});
    expect(recovery.findRecoveryAccount).toHaveBeenCalledWith(admin, "ana@correo.com");
    expect(codes.checkCode).toHaveBeenCalledWith(admin, "u1", "123456", "recovery");
  });

  test("cuenta sin confirmar con el código correcto: la borra y lleva al registro", async () => {
    recovery.findRecoveryAccount.mockResolvedValue({ id: "u3", hasPassword: true, confirmed: false });
    await expect(verifyRecoveryCode("ana@correo.com", "123456")).rejects.toThrow("NEXT_REDIRECT:/registro?aviso=sin-confirmar");
    expect(deleteUser).toHaveBeenCalledWith("u3");
    expect(recovery.createRecoveryToken).not.toHaveBeenCalled();
  });

  test("cuenta sin confirmar que no se pudo borrar: error general", async () => {
    recovery.findRecoveryAccount.mockResolvedValue({ id: "u3", hasPassword: true, confirmed: false });
    deleteUser.mockResolvedValue({ error: { message: "falló" } });
    expect(await verifyRecoveryCode("ana@correo.com", "123456")).toEqual({ error: "No pudimos revisar el código. Intenta de nuevo." });
    expect(redirect).not.toHaveBeenCalled();
  });

  test("cuenta confirmada con el código correcto: guarda el permiso y lleva a la contraseña nueva", async () => {
    await expect(verifyRecoveryCode("ana@correo.com", "123456")).rejects.toThrow("NEXT_REDIRECT:/nueva-contrasena");
    expect(recovery.createRecoveryToken).toHaveBeenCalledWith(admin, "u1");
    expect(recovery.setRecoveryCookie).toHaveBeenCalledWith("token", EXPIRES);
    expect(deleteUser).not.toHaveBeenCalled();
  });

  test("si no se pudo crear el permiso: error general y sin cookie", async () => {
    recovery.createRecoveryToken.mockResolvedValue(null);
    expect(await verifyRecoveryCode("ana@correo.com", "123456")).toEqual({ error: "No pudimos revisar el código. Intenta de nuevo." });
    expect(recovery.setRecoveryCookie).not.toHaveBeenCalled();
  });
});
