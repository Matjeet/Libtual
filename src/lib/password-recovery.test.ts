// @vitest-environment node
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  clearRecoveryCookie,
  createRecoveryToken,
  findRecoveryAccount,
  getRecoveryToken,
  recoveryUserFromToken,
  revokeSessions,
  sendRecovery,
  setRecoveryCookie,
} from "./password-recovery";

const sendEmail = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email", () => ({ sendEmail }));
const codes = vi.hoisted(() => ({ issueAndSendCode: vi.fn(), resendWait: vi.fn() }));
vi.mock("@/lib/email-verification", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email-verification")>()),
  ...codes,
}));
const jar = vi.hoisted(() => new Map<string, { value: string; options?: Record<string, unknown> }>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options?: Record<string, unknown>) => jar.set(name, { value, options }),
    delete: (name: string) => jar.delete(name),
  }),
}));

const NOW = new Date("2026-12-08T12:00:00Z");
const HOUR = 60 * 60_000;
type Account = { id: string; has_password: boolean; confirmed: boolean };
type OtpRow = { user_id: string; purpose: string; expires_at: string; token_hash: string | null };
type RequestRow = { user_id: string; sent_at: string; window_start: string; sent_count: number };

function fakeAdmin({ account = null as Account | null, otps = [] as OtpRow[], requests = [] as RequestRow[] } = {}) {
  const calls: string[] = [];
  const otpTable = {
    update: (patch: Partial<OtpRow>) => ({
      eq: async (_column: string, userId: string) => {
        calls.push("email_otps.update");
        otps.filter((row) => row.user_id === userId).forEach((row) => Object.assign(row, patch));
        return { error: null };
      },
    }),
    select: () => ({
      eq: (column: keyof OtpRow, value: string) => ({
        maybeSingle: async () => {
          calls.push("email_otps.select");
          return { data: otps.find((row) => row[column] === value) ?? null, error: null };
        },
      }),
    }),
  };
  // claim_recovery_request: revisa la espera y el tope y guarda el pedido en un solo paso (atómico, como la función SQL).
  function claimRequest({ p_user, p_wait_seconds, p_daily_limit }: { p_user: string; p_wait_seconds: number; p_daily_limit: number }) {
    const now = NOW.toISOString();
    const last = requests.find((row) => row.user_id === p_user);
    if (!last) {
      requests.push({ user_id: p_user, sent_at: now, window_start: now, sent_count: 1 });
      return true;
    }
    const windowClosed = NOW.getTime() - new Date(last.window_start).getTime() >= 24 * HOUR;
    if (NOW.getTime() - new Date(last.sent_at).getTime() < p_wait_seconds * 1000) return false;
    if (!windowClosed && last.sent_count >= p_daily_limit) return false;
    Object.assign(last, { sent_at: now, window_start: windowClosed ? now : last.window_start, sent_count: windowClosed ? 1 : last.sent_count + 1 });
    return true;
  }
  const admin = {
    rpc: vi.fn(async (name: string, args?: unknown) => {
      calls.push(`rpc:${name}`);
      if (name === "recovery_account") return { data: account ? [account] : [], error: null };
      if (name === "claim_recovery_request") return { data: claimRequest(args as Parameters<typeof claimRequest>[0]), error: null };
      return { data: null, error: null };
    }),
    from: (table: string) => {
      if (table === "email_otps") return otpTable;
      throw new Error(`tabla inesperada: ${table}`);
    },
    auth: { admin: { getUserById: vi.fn(async (id: string) => ({ data: { user: { id, email: "ana@correo.com" } }, error: null })) } },
  };
  return { admin: admin as unknown as SupabaseClient, raw: admin, calls, otps, requests };
}

const withPassword: Account = { id: "u1", has_password: true, confirmed: true };
const googleOnly: Account = { id: "u2", has_password: false, confirmed: true };
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

beforeEach(() => {
  sendEmail.mockReset().mockResolvedValue(true);
  codes.issueAndSendCode.mockReset().mockResolvedValue(true);
  codes.resendWait.mockReset().mockResolvedValue(0);
  jar.clear();
});

describe("findRecoveryAccount", () => {
  test("pasa el correo a la función SQL y devuelve la cuenta", async () => {
    const { admin, raw } = fakeAdmin({ account: withPassword });
    expect(await findRecoveryAccount(admin, "ana@correo.com")).toEqual({ id: "u1", hasPassword: true, confirmed: true });
    expect(raw.rpc).toHaveBeenCalledWith("recovery_account", { p_email: "ana@correo.com" });
  });

  test("sin cuenta da null", async () => {
    expect(await findRecoveryAccount(fakeAdmin().admin, "nadie@correo.com")).toBeNull();
  });
});

describe("sendRecovery", () => {
  test("con contraseña envía un código de recuperación", async () => {
    const { admin } = fakeAdmin({ account: withPassword });
    await sendRecovery(admin, "ana@correo.com", NOW);
    expect(codes.issueAndSendCode).toHaveBeenCalledWith(admin, "u1", "ana@correo.com", "recovery");
  });

  test("con contraseña respeta la espera", async () => {
    codes.resendWait.mockResolvedValue(30);
    const { admin } = fakeAdmin({ account: withPassword });
    await sendRecovery(admin, "ana@correo.com", NOW);
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("solo Google envía el aviso sin tocar email_otps", async () => {
    const { admin, calls, requests } = fakeAdmin({ account: googleOnly });
    await sendRecovery(admin, "ana@correo.com", NOW);
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "ana@correo.com", subject: "Cómo ingresar a Libtual" }));
    expect(requests).toEqual([{ user_id: "u2", sent_at: NOW.toISOString(), window_start: NOW.toISOString(), sent_count: 1 }]);
    expect(calls.some((call) => call.startsWith("email_otps"))).toBe(false);
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
    expect(codes.resendWait).not.toHaveBeenCalled();
  });

  test("solo Google no repite el aviso antes de 60 s", async () => {
    const { admin } = fakeAdmin({
      account: googleOnly,
      requests: [{ user_id: "u2", sent_at: ago(30_000), window_start: ago(30_000), sent_count: 1 }],
    });
    await sendRecovery(admin, "ana@correo.com", NOW);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  test("solo Google vuelve a avisar pasados 60 s", async () => {
    const { admin } = fakeAdmin({
      account: googleOnly,
      requests: [{ user_id: "u2", sent_at: ago(60_000), window_start: ago(60_000), sent_count: 1 }],
    });
    await sendRecovery(admin, "ana@correo.com", NOW);
    expect(sendEmail).toHaveBeenCalledOnce();
  });

  test("con contraseña cuenta el pedido en la ventana del día", async () => {
    const { admin, requests } = fakeAdmin({
      account: withPassword,
      requests: [{ user_id: "u1", sent_at: ago(HOUR), window_start: ago(2 * HOUR), sent_count: 3 }],
    });
    await sendRecovery(admin, "ana@correo.com", NOW);
    expect(codes.issueAndSendCode).toHaveBeenCalledOnce();
    expect(requests).toEqual([{ user_id: "u1", sent_at: NOW.toISOString(), window_start: ago(2 * HOUR), sent_count: 4 }]);
  });

  test("no envía más de 10 pedidos en 24 horas, con o sin contraseña", async () => {
    for (const account of [withPassword, googleOnly]) {
      const { admin } = fakeAdmin({
        account,
        requests: [{ user_id: account.id, sent_at: ago(HOUR), window_start: ago(20 * HOUR), sent_count: 10 }],
      });
      await sendRecovery(admin, "ana@correo.com", NOW);
    }
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  test("pedidos en paralelo envían uno solo", async () => {
    const { admin } = fakeAdmin({ account: withPassword });
    await Promise.all(Array.from({ length: 20 }, () => sendRecovery(admin, "ana@correo.com", NOW)));
    expect(codes.issueAndSendCode).toHaveBeenCalledOnce();
  });

  test("pasadas 24 horas la cuenta vuelve a empezar", async () => {
    const { admin, requests } = fakeAdmin({
      account: withPassword,
      requests: [{ user_id: "u1", sent_at: ago(HOUR), window_start: ago(24 * HOUR), sent_count: 10 }],
    });
    await sendRecovery(admin, "ana@correo.com", NOW);
    expect(codes.issueAndSendCode).toHaveBeenCalledOnce();
    expect(requests[0]).toMatchObject({ window_start: NOW.toISOString(), sent_count: 1 });
  });

  test("sin cuenta no hace nada", async () => {
    await sendRecovery(fakeAdmin().admin, "nadie@correo.com", NOW);
    expect(sendEmail).not.toHaveBeenCalled();
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("nunca lanza errores", async () => {
    const { admin, raw } = fakeAdmin({ account: withPassword });
    raw.rpc.mockRejectedValueOnce(new Error("red"));
    await expect(sendRecovery(admin, "ana@correo.com", NOW)).resolves.toBeUndefined();
  });
});

describe("token de recuperación", () => {
  const otp = (overrides: Partial<OtpRow> = {}): OtpRow => ({
    user_id: "u1",
    purpose: "recovery",
    expires_at: new Date(NOW.getTime() + 15 * 60_000).toISOString(),
    token_hash: null,
    ...overrides,
  });

  test("el token se guarda como hash y se recupera", async () => {
    const { admin, otps } = fakeAdmin({ otps: [otp()] });
    const token = await createRecoveryToken(admin, "u1");
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(otps[0].token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(otps[0].token_hash).not.toBe(token);
    expect(await recoveryUserFromToken(admin, token!, NOW)).toEqual({ userId: "u1", email: "ana@correo.com" });
  });

  test("token vencido da null", async () => {
    const { admin, otps } = fakeAdmin({ otps: [otp()] });
    const token = await createRecoveryToken(admin, "u1");
    otps[0].expires_at = NOW.toISOString();
    expect(await recoveryUserFromToken(admin, token!, NOW)).toBeNull();
  });

  test("token de otro propósito da null", async () => {
    const { admin, otps } = fakeAdmin({ otps: [otp()] });
    const token = await createRecoveryToken(admin, "u1");
    otps[0].purpose = "delete";
    expect(await recoveryUserFromToken(admin, token!, NOW)).toBeNull();
  });

  test("token desconocido da null", async () => {
    const { admin } = fakeAdmin({ otps: [otp({ token_hash: "f".repeat(64) })] });
    expect(await recoveryUserFromToken(admin, "x".repeat(43), NOW)).toBeNull();
  });
});

describe("cookie de recuperación", () => {
  test("se guarda httpOnly hasta que vence el código y se lee", async () => {
    const token = "a".repeat(43);
    const expiresAt = new Date(NOW.getTime() + 15 * 60_000).toISOString();
    await setRecoveryCookie(token, expiresAt);
    expect(jar.get("libtual_recuperacion")).toEqual({
      value: token,
      options: expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/", expires: new Date(expiresAt) }),
    });
    expect(await getRecoveryToken()).toBe(token);
    await clearRecoveryCookie();
    expect(await getRecoveryToken()).toBeNull();
  });

  test("solo acepta el formato del token", async () => {
    await setRecoveryCookie("no-es-un-token", new Date(NOW.getTime() + 60_000).toISOString());
    expect(await getRecoveryToken()).toBeNull();
  });
});

describe("revokeSessions", () => {
  test("llama a la función SQL con el usuario", async () => {
    const { admin, raw } = fakeAdmin();
    expect(await revokeSessions(admin, "u1")).toBe(true);
    expect(raw.rpc).toHaveBeenCalledWith("revoke_user_sessions", { p_user: "u1" });
  });
});
