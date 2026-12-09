// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { checkUsername, deleteAccount, deleteAccountWithCode, sendDeleteCode, updateUsername } from "./profile";

// Supabase simulado: sesión, perfil actual, RPC de disponibilidad y resultado del update.
const db = vi.hoisted(() => ({
  userId: "user-1" as string | undefined,
  current: "ana_23",
  rpc: vi.fn(),
  update: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getClaims: async () => ({ data: db.userId ? { claims: { sub: db.userId, email: "ana@correo.com" } } : null }),
      signOut: db.signOut,
    },
    rpc: db.rpc,
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { username: db.current } }) }) }),
      update: (values: unknown) => ({ eq: () => ({ select: () => ({ maybeSingle: () => db.update(values) }) }) }),
    }),
  }),
}));
const deleteUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ auth: { admin: { deleteUser } } }) }));
const codes = vi.hoisted(() => ({ checkCode: vi.fn(), codeExpiresAt: vi.fn(), issueAndSendCode: vi.fn(), resendWait: vi.fn() }));
const EXPIRES_AT = "2026-12-08T10:15:00.000Z";
vi.mock("@/lib/email-verification", () => codes);
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ refresh }));

beforeEach(() => {
  db.userId = "user-1";
  db.current = "ana_23";
  db.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  db.update.mockReset().mockImplementation(async ({ username }: { username: string }) => ({ data: { username }, error: null }));
  refresh.mockReset();
  db.signOut.mockReset().mockResolvedValue({ error: null });
  deleteUser.mockReset().mockResolvedValue({ error: null });
  codes.checkCode.mockReset().mockResolvedValue("ok");
  codes.issueAndSendCode.mockReset().mockResolvedValue(true);
  codes.resendWait.mockReset().mockResolvedValue(0);
  codes.codeExpiresAt.mockReset().mockResolvedValue(EXPIRES_AT);
});

describe("checkUsername", () => {
  test("aplica las reglas del registro antes de consultar la base de datos", async () => {
    expect(await checkUsername("ab")).toEqual({ error: "El nombre de usuario debe tener entre 3 y 20 caracteres." });
    expect(await checkUsername("ana maría")).toEqual({ error: "Usa solo letras sin tildes, números y guion bajo (_), sin espacios." });
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("rechaza un nombre que ya existe", async () => {
    db.rpc.mockResolvedValue({ data: false, error: null });
    expect(await checkUsername(" pedro ")).toEqual({ error: "Ese nombre de usuario ya está en uso. Prueba con otro." });
    expect(db.rpc).toHaveBeenCalledWith("is_username_available", { p_username: "pedro" });
  });

  test("acepta un nombre libre y no escribe nada", async () => {
    expect(await checkUsername("ana_lee")).toEqual({ username: "ana_lee" });
    expect(db.update).not.toHaveBeenCalled();
  });

  test("cambiar solo mayúsculas del propio nombre no choca consigo mismo", async () => {
    expect(await checkUsername("Ana_23")).toEqual({ username: "Ana_23" });
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("el mismo nombre o sin sesión no se aceptan", async () => {
    expect(await checkUsername("ana_23")).toEqual({ error: "Ese ya es tu nombre de usuario." });
    db.userId = undefined;
    expect(await checkUsername("ana_lee")).toEqual({ error: "Tu sesión terminó. Vuelve a ingresar." });
  });
});

describe("updateUsername", () => {
  test("vuelve a validar, guarda y refresca la página", async () => {
    expect(await updateUsername(" ana_lee ")).toEqual({ username: "ana_lee" });
    expect(db.update).toHaveBeenCalledWith({ username: "ana_lee" });
    expect(refresh).toHaveBeenCalled();
  });

  test("si otra persona tomó el nombre justo antes, lo informa", async () => {
    db.update.mockResolvedValue({ data: null, error: { code: "23505" } });
    expect(await updateUsername("ana_lee")).toEqual({ error: "Ese nombre de usuario ya está en uso. Prueba con otro." });
    expect(refresh).not.toHaveBeenCalled();
  });

  test("sin permiso de escritura o ante otro error, da un mensaje genérico", async () => {
    db.update.mockResolvedValue({ data: null, error: null });
    expect(await updateUsername("ana_lee")).toEqual({ error: "No pudimos actualizar tu nombre de usuario. Intenta de nuevo." });
  });
});

describe("deleteAccount", () => {
  test("sin contraseña o sin sesión no llama a la base de datos", async () => {
    expect(await deleteAccount("")).toEqual({ error: "Escribe tu contraseña." });
    db.userId = undefined;
    expect(await deleteAccount("Clave#2026")).toEqual({ error: "Tu sesión terminó. Vuelve a ingresar." });
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("con la contraseña incorrecta no elimina nada ni cierra la sesión", async () => {
    db.rpc.mockResolvedValue({ data: false, error: null });
    expect(await deleteAccount("otra")).toEqual({ error: "La contraseña no es correcta." });
    expect(db.rpc).toHaveBeenCalledWith("delete_own_account", { p_password: "otra" });
    expect(db.signOut).not.toHaveBeenCalled();
  });

  test("si la base de datos falla da un mensaje genérico", async () => {
    db.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect(await deleteAccount("Clave#2026")).toEqual({ error: "No pudimos eliminar tu cuenta. Intenta de nuevo." });
  });

  test("con la contraseña correcta elimina la cuenta sin cerrar aún la sesión", async () => {
    db.rpc.mockResolvedValue({ data: true, error: null });
    expect(await deleteAccount(" Clave#2026 ")).toEqual({ deleted: true });
    // La contraseña se envía tal cual: los espacios pueden ser parte de ella.
    expect(db.rpc).toHaveBeenCalledWith("delete_own_account", { p_password: " Clave#2026 " });
    // Cerrarla aquí haría que Next redirija antes de mostrar la despedida.
    expect(db.signOut).not.toHaveBeenCalled();
  });
});

describe("sendDeleteCode", () => {
  test("envía al correo de la sesión un código para eliminar la cuenta y devuelve su vencimiento", async () => {
    expect(await sendDeleteCode()).toEqual({ sent: true, expiresAt: EXPIRES_AT });
    expect(codes.issueAndSendCode).toHaveBeenCalledWith(expect.anything(), "user-1", "ana@correo.com", "delete");
  });

  test("respeta la espera entre códigos y devuelve el vencimiento del código que ya se envió", async () => {
    codes.resendWait.mockResolvedValue(42);
    expect(await sendDeleteCode()).toEqual({ error: "Espera 42 segundos para pedir otro código.", expiresAt: EXPIRES_AT });
    expect(codes.issueAndSendCode).not.toHaveBeenCalled();
  });

  test("si el correo no sale lo informa; sin sesión no envía nada", async () => {
    codes.issueAndSendCode.mockResolvedValue(false);
    expect(await sendDeleteCode()).toEqual({ error: "No pudimos enviar el código. Intenta de nuevo en un momento." });
    db.userId = undefined;
    expect(await sendDeleteCode()).toEqual({ error: "Tu sesión terminó. Vuelve a ingresar." });
  });
});

describe("deleteAccountWithCode", () => {
  test("con el código correcto elimina el usuario", async () => {
    expect(await deleteAccountWithCode("123456")).toEqual({ deleted: true });
    expect(codes.checkCode).toHaveBeenCalledWith(expect.anything(), "user-1", "123456", "delete");
    expect(deleteUser).toHaveBeenCalledWith("user-1");
  });

  test("un código incompleto, incorrecto o vencido no elimina nada", async () => {
    expect(await deleteAccountWithCode("123")).toEqual({ error: "Escribe los 6 dígitos del código." });
    codes.checkCode.mockResolvedValue("wrong");
    expect(await deleteAccountWithCode("123456")).toEqual({ error: "El código no es correcto." });
    codes.checkCode.mockResolvedValue("expired");
    expect(await deleteAccountWithCode("123456")).toEqual({ error: "El código venció. Pide uno nuevo." });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  test("si Supabase no lo borra, da un mensaje genérico", async () => {
    deleteUser.mockResolvedValue({ error: { message: "fail" } });
    expect(await deleteAccountWithCode("123456")).toEqual({ error: "No pudimos eliminar tu cuenta. Intenta de nuevo." });
  });
});
