// @vitest-environment node
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { accountUsesGoogleEmail, checkCode, generateCode, issueAndSendCode, issueCode, resendWait } from "./email-verification";

const sendEmail = vi.hoisted(() => vi.fn());
vi.mock("@/lib/email", () => ({ sendEmail }));
// Números que devolverá randomInt antes de volver a los aleatorios (para forzar una colisión).
const nextRandom = vi.hoisted(() => [] as number[]);
vi.mock("node:crypto", async (importOriginal) => {
  const crypto = await importOriginal<typeof import("node:crypto")>();
  return { ...crypto, randomInt: (min: number, max: number) => nextRandom.shift() ?? crypto.randomInt(min, max) };
});
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));

type Row = {
  user_id: string;
  code: string;
  attempts: number;
  created_at: string;
  expires_at: string;
  purpose: string;
  token_hash: string | null;
};

// Tabla email_otps en memoria, con la restricción unique del código.
function fakeAdmin(rows: Row[] = []) {
  const table = {
    rows,
    select: () => ({
      eq: (column: keyof Row, value: string) => ({
        // Una copia, como devuelve la base: cambiar la fila después no cambia lo que ya se leyó.
        maybeSingle: async () => {
          const found = rows.find((row) => row[column] === value);
          return { data: found ? { ...found } : null, error: null };
        },
      }),
    }),
    upsert: async (row: Row) => {
      if (rows.some((other) => other.code === row.code && other.user_id !== row.user_id)) return { error: { code: "23505" } };
      const index = rows.findIndex((other) => other.user_id === row.user_id);
      if (index >= 0) rows[index] = row;
      else rows.push(row);
      return { error: null };
    },
    update: (patch: Partial<Row>) => ({
      eq: async (_column: string, userId: string) => {
        rows.filter((row) => row.user_id === userId).forEach((row) => Object.assign(row, patch));
        return { error: null };
      },
    }),
    delete: () => ({
      eq: async (_column: string, userId: string) => {
        rows.splice(0, rows.length, ...rows.filter((row) => row.user_id !== userId));
        return { error: null };
      },
    }),
  };
  // use_code_attempt: suma el intento y devuelve la fila en un solo paso (atómico, como el update de la función SQL).
  const rpc = async (name: string, args: { p_user: string; p_purpose: string; p_max: number }) => {
    if (name !== "use_code_attempt") throw new Error(`rpc inesperada: ${name}`);
    const found = rows.find((row) => row.user_id === args.p_user && row.purpose === args.p_purpose && row.attempts < args.p_max);
    if (!found) return { data: [], error: null };
    found.attempts += 1;
    return { data: [{ code: found.code, attempts: found.attempts, expires_at: found.expires_at }], error: null };
  };
  return { table, admin: { from: () => table, rpc } as unknown as SupabaseClient };
}

const NOW = new Date("2026-12-06T12:00:00Z");
const row = (overrides: Partial<Row> = {}): Row => ({
  user_id: "u1",
  code: "123456",
  attempts: 0,
  created_at: NOW.toISOString(),
  expires_at: new Date(NOW.getTime() + 15 * 60_000).toISOString(),
  purpose: "verify",
  token_hash: null,
  ...overrides,
});

beforeEach(() => {
  sendEmail.mockReset().mockResolvedValue(true);
  nextRandom.length = 0;
});

describe("generateCode", () => {
  test("siempre son 6 dígitos, con ceros a la izquierda", () => {
    for (let i = 0; i < 200; i++) expect(generateCode()).toMatch(/^\d{6}$/);
  });
});

describe("issueCode", () => {
  test("completa con ceros a la izquierda", async () => {
    nextRandom.push(42);
    expect(await issueCode(fakeAdmin().admin, "u1", "verify", NOW)).toBe("000042");
  });

  test("guarda un código de 6 dígitos que vence en 15 minutos", async () => {
    const { admin, table } = fakeAdmin();
    const code = await issueCode(admin, "u1", "verify", NOW);
    expect(code).toMatch(/^\d{6}$/);
    expect(table.rows).toEqual([row({ code: code! })]);
  });

  test("si el código ya existe en la tabla, genera otro antes de guardarlo", async () => {
    const { admin, table } = fakeAdmin([row({ user_id: "otro", code: "111111" })]);
    nextRandom.push(111111, 222222);

    const code = await issueCode(admin, "u1", "verify", NOW);
    expect(code).toBe("222222");
    expect(table.rows.map((r) => r.code).sort()).toEqual(["111111", "222222"]);
  });

  test("reemplaza el código anterior del mismo usuario", async () => {
    const { admin, table } = fakeAdmin([row({ code: "999999", attempts: 3 })]);
    const code = await issueCode(admin, "u1", "verify", NOW);
    expect(table.rows).toEqual([row({ code: code! })]);
  });
});

describe("issueCode y el propósito", () => {
  test("issueCode guarda el propósito", async () => {
    const { admin, table } = fakeAdmin();
    await issueCode(admin, "u1", "recovery", NOW);
    expect(table.rows[0].purpose).toBe("recovery");
  });

  test("issueCode borra el permiso de un código anterior", async () => {
    const { admin, table } = fakeAdmin([row({ token_hash: "abc" })]);
    await issueCode(admin, "u1", "recovery", NOW);
    expect(table.rows[0].token_hash).toBeNull();
  });
});

describe("issueAndSendCode", () => {
  test("issueAndSendCode usa el texto de recuperación", async () => {
    const { admin } = fakeAdmin();
    await issueAndSendCode(admin, "u1", "ana@correo.com", "recovery");
    expect(sendEmail.mock.calls[0][0].subject).toBe("Código para recuperar tu contraseña - Libtual");
  });

  test("con el texto de cambio: guarda el propósito recovery y envía el correo de cambiar la contraseña", async () => {
    const { admin, table } = fakeAdmin();
    expect(await issueAndSendCode(admin, "u1", "ana@correo.com", "recovery", "change")).toBe(true);
    expect(table.rows[0].purpose).toBe("recovery");
    const email = sendEmail.mock.calls[0][0];
    expect(email.subject).toBe("Código para cambiar tu contraseña - Libtual");
    expect(email.text).toContain(`Usa este código para cambiar tu contraseña: ${table.rows[0].code}`);
  });

  test("envía el código al correo", async () => {
    const { admin, table } = fakeAdmin();
    expect(await issueAndSendCode(admin, "u1", "ana@correo.com", "verify")).toBe(true);
    const [{ code }] = table.rows;
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "ana@correo.com", subject: "Código de verificación - Libtual", text: expect.stringContaining(code) }),
    );
    expect(sendEmail.mock.calls[0][0].html).toContain(code);
  });

  test("si el correo no sale, borra el código para poder pedir otro de inmediato", async () => {
    sendEmail.mockResolvedValue(false);
    const { admin, table } = fakeAdmin();
    expect(await issueAndSendCode(admin, "u1", "ana@correo.com", "verify")).toBe(false);
    expect(table.rows).toEqual([]);
  });
});

describe("checkCode", () => {
  test("código correcto y vigente", async () => {
    const { admin, table } = fakeAdmin([row()]);
    expect(await checkCode(admin, "u1", "123456", "verify", NOW)).toBe("ok");
    // La fila se borra después de confirmar el correo, no aquí.
    expect(table.rows).toHaveLength(1);
  });

  test("código incorrecto: suma un intento", async () => {
    const { admin, table } = fakeAdmin([row()]);
    expect(await checkCode(admin, "u1", "000000", "verify", NOW)).toBe("wrong");
    expect(table.rows[0].attempts).toBe(1);
  });

  test("el quinto intento fallido bloquea el código, aunque después se escriba el correcto", async () => {
    const { admin } = fakeAdmin([row({ attempts: 4 })]);
    expect(await checkCode(admin, "u1", "000000", "verify", NOW)).toBe("locked");
    expect(await checkCode(admin, "u1", "123456", "verify", NOW)).toBe("locked");
  });

  test("código vencido", async () => {
    const { admin } = fakeAdmin([row({ expires_at: NOW.toISOString() })]);
    expect(await checkCode(admin, "u1", "123456", "verify", NOW)).toBe("expired");
  });

  test("los intentos en paralelo cuentan todos: no se pueden probar más de 5 códigos", async () => {
    const { admin, table } = fakeAdmin([row()]);
    const guesses = Array.from({ length: 20 }, (_, i) => String(i).padStart(6, "0"));
    const results = await Promise.all(guesses.map((guess) => checkCode(admin, "u1", guess, "verify", NOW)));
    expect(results.filter((result) => result === "wrong")).toHaveLength(4);
    expect(results.filter((result) => result === "locked")).toHaveLength(16);
    expect(table.rows[0].attempts).toBe(5);
  });

  test("checkCode no acepta un código de otro propósito", async () => {
    const { admin, table } = fakeAdmin([row({ purpose: "delete" })]);
    expect(await checkCode(admin, "u1", "123456", "recovery", NOW)).toBe("missing");
    expect(table.rows[0].attempts).toBe(0);
  });

  test("sin código guardado", async () => {
    const { admin } = fakeAdmin();
    expect(await checkCode(admin, "u1", "123456", "verify", NOW)).toBe("missing");
  });
});

describe("accountUsesGoogleEmail", () => {
  test("explica que la cuenta usa Google y dónde ingresar", () => {
    const { text, html } = accountUsesGoogleEmail();
    expect(text).toContain("usa Google para ingresar");
    expect(text).toContain("libtual.com/ingresar");
    expect(html).toContain("Tu cuenta usa Google");
  });
});

describe("resendWait", () => {
  test("espera 60 segundos desde el último código", async () => {
    const { admin } = fakeAdmin([row()]);
    expect(await resendWait(admin, "u1", new Date(NOW.getTime() + 20_000))).toBe(40);
    expect(await resendWait(admin, "u1", new Date(NOW.getTime() + 60_000))).toBe(0);
  });

  test("sin código no hay que esperar", async () => {
    const { admin } = fakeAdmin();
    expect(await resendWait(admin, "u1", NOW)).toBe(0);
  });
});
