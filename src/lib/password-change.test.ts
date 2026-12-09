// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { sendChangeCode, verifyChangeCode } from "./password-change";

const session = vi.hoisted(() => ({ userId: "u1" as string | undefined }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getClaims: async () => ({ data: session.userId ? { claims: { sub: session.userId, email: "ana@correo.com" } } : null }),
    },
  }),
}));
const rpc = vi.hoisted(() => vi.fn());
// Último pedido registrado en recovery_requests (lo que usa la reserva para la espera de 60 s).
const lastRequest = vi.hoisted(() => ({ value: { data: null as { sent_at: string } | null, error: null as unknown } }));
const admin = vi.hoisted(() => ({
  rpc,
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => lastRequest.value }) }) }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => admin }));
const codes = vi.hoisted(() => ({ checkCode: vi.fn(), codeExpiresAt: vi.fn(), issueAndSendCode: vi.fn(), resendWait: vi.fn() }));
vi.mock("@/lib/email-verification", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email-verification")>()),
  ...codes,
}));
const recovery = vi.hoisted(() => ({ createRecoveryToken: vi.fn(), findRecoveryAccount: vi.fn(), setRecoveryCookie: vi.fn() }));
vi.mock("@/lib/password-recovery", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/password-recovery")>()),
  ...recovery,
}));

const EXPIRES = "2026-12-08T12:15:00.000Z";
const SESSION_ENDED = { error: "Tu sesión terminó. Vuelve a ingresar." };
const SEND_ERROR = { error: "No pudimos enviar el código. Intenta de nuevo en un momento." };

beforeEach(() => {
  session.userId = "u1";
  rpc.mockReset().mockResolvedValue({ data: true, error: null });
  lastRequest.value = { data: null, error: null };
  codes.checkCode.mockReset().mockResolvedValue("ok");
  codes.codeExpiresAt.mockReset().mockResolvedValue(EXPIRES);
  codes.issueAndSendCode.mockReset().mockResolvedValue(true);
  codes.resendWait.mockReset().mockResolvedValue(0);
  recovery.createRecoveryToken.mockReset().mockResolvedValue("token");
  recovery.findRecoveryAccount.mockReset().mockResolvedValue({ id: "u1", hasPassword: true, confirmed: true });
  recovery.setRecoveryCookie.mockReset();
});

describe("sendChangeCode", () => {
  test("sin sesión: no pide ni envía nada", async () => {
    session.userId = undefined;
    expect(await sendChangeCode()).toEqual(SESSION_ENDED);
    expect(rpc).not.toHaveBeenCalled();
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("cuenta sin contraseña: no envía código", async () => {
    recovery.findRecoveryAccount.mockResolvedValue({ id: "u1", hasPassword: false, confirmed: true });
    expect(await sendChangeCode()).toEqual({ error: "Tu cuenta no tiene contraseña." });
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("reserva el pedido con la espera y el tope del día, y envía el código con el texto de cambio", async () => {
    expect(await sendChangeCode()).toEqual({ sent: true, expiresAt: EXPIRES });
    expect(recovery.findRecoveryAccount).toHaveBeenCalledWith(admin, "ana@correo.com");
    expect(rpc).toHaveBeenCalledWith("claim_recovery_request", { p_user: "u1", p_wait_seconds: 60, p_daily_limit: 10 });
    expect(codes.issueAndSendCode).toHaveBeenCalledWith(admin, "u1", "ana@correo.com", "recovery", "change");
  });

  const secondsAgo = (seconds: number) => new Date(Date.now() - seconds * 1000).toISOString();

  test("antes de los 60 s con un código vigente: devuelve la espera y su vencimiento, sin error", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    lastRequest.value = { data: { sent_at: secondsAgo(18) }, error: null };
    expect(await sendChangeCode()).toEqual({ wait: 42, expiresAt: EXPIRES });
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("antes de los 60 s sin código (el envío anterior falló o ya se usó): dice cuánto esperar", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    lastRequest.value = { data: { sent_at: secondsAgo(18) }, error: null };
    codes.codeExpiresAt.mockResolvedValue(null);
    expect(await sendChangeCode()).toEqual({ wait: 42, error: "Espera 42 segundos para pedir otro código." });
  });

  test("con el tope del día: pide intentar mañana", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    lastRequest.value = { data: { sent_at: secondsAgo(120) }, error: null };
    expect(await sendChangeCode()).toEqual({ error: "Ya pediste muchos códigos hoy. Intenta de nuevo mañana." });
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("si la cuenta del correo no es la de la sesión: no envía", async () => {
    recovery.findRecoveryAccount.mockResolvedValue({ id: "otra", hasPassword: true, confirmed: true });
    expect(await sendChangeCode()).toEqual({ error: "Tu cuenta no tiene contraseña." });
    expect(rpc).not.toHaveBeenCalled();
  });

  test("si falla la reserva o el envío: error general", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect(await sendChangeCode()).toEqual(SEND_ERROR);
    rpc.mockResolvedValue({ data: true, error: null });
    codes.issueAndSendCode.mockResolvedValue(false);
    expect(await sendChangeCode()).toEqual(SEND_ERROR);
  });
});

describe("verifyChangeCode", () => {
  test("rechaza lo que no son 6 dígitos sin revisar nada", async () => {
    expect(await verifyChangeCode("12a")).toEqual({ error: "Escribe los 6 dígitos del código." });
    expect(codes.checkCode).not.toHaveBeenCalled();
  });

  test("sin sesión: no revisa el código", async () => {
    session.userId = undefined;
    expect(await verifyChangeCode("123456")).toEqual(SESSION_ENDED);
    expect(codes.checkCode).not.toHaveBeenCalled();
  });

  test.each([
    ["wrong", "El código no es correcto."],
    ["expired", "El código venció. Pide uno nuevo."],
    ["locked", "Demasiados intentos con este código. Pide uno nuevo."],
    ["missing", "Pide un código nuevo."],
    ["error", "No pudimos revisar el código. Intenta de nuevo."],
  ])("código %s: lo dice y no da permiso", async (check, error) => {
    codes.checkCode.mockResolvedValue(check);
    expect(await verifyChangeCode("123456")).toEqual({ error });
    expect(recovery.setRecoveryCookie).not.toHaveBeenCalled();
  });

  test("código correcto: revisa el propósito recovery y guarda el permiso en la cookie", async () => {
    expect(await verifyChangeCode("123456")).toEqual({ ok: true });
    expect(codes.checkCode).toHaveBeenCalledWith(admin, "u1", "123456", "recovery");
    expect(recovery.setRecoveryCookie).toHaveBeenCalledWith("token", EXPIRES);
  });

  test("si no se puede crear el permiso o leer el vencimiento: error general", async () => {
    recovery.createRecoveryToken.mockResolvedValue(null);
    expect(await verifyChangeCode("123456")).toEqual({ error: "No pudimos revisar el código. Intenta de nuevo." });
    recovery.createRecoveryToken.mockResolvedValue("token");
    codes.codeExpiresAt.mockResolvedValue(null);
    expect(await verifyChangeCode("123456")).toEqual({ error: "No pudimos revisar el código. Intenta de nuevo." });
    expect(recovery.setRecoveryCookie).not.toHaveBeenCalled();
  });
});
