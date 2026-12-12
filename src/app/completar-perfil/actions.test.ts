// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { completeProfile, discardIncompleteAccount } from "./actions";

// Supabase simulado: sesión, país, perfil existente y los RPC.
const db = vi.hoisted(() => ({
  userId: "u1" as string | undefined,
  country: null as { code: string; name: string; adult_age: number } | null,
  profile: null as { id: string } | null,
  rpc: vi.fn(),
  signOut: vi.fn(),
  deleteUser: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: db.userId ? { claims: { sub: db.userId } } : null }), signOut: db.signOut },
    from: (table: string) => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: table === "countries" ? db.country : db.profile }) }) }),
    }),
    rpc: db.rpc,
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ auth: { admin: { deleteUser: db.deleteUser } } }) }));
vi.mock("@/lib/password-recovery", () => ({ clearRecoveryCookie: async () => {} }));

const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect }));

function yearsAgo(years: number) {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  return date.toISOString().slice(0, 10);
}

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  const values = { username: " ana_23 ", country: "CO", birthDate: yearsAgo(30), terms: "on", privacy: "on", ...overrides };
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

beforeEach(() => {
  db.userId = "u1";
  db.country = { code: "CO", name: "Colombia", adult_age: 18 };
  db.profile = null;
  db.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  db.signOut.mockReset().mockResolvedValue({ error: null });
  db.deleteUser.mockReset().mockResolvedValue({ error: null });
  redirect.mockClear();
});

describe("completeProfile (server action)", () => {
  test("con datos válidos crea el perfil y lleva a /inicio", async () => {
    await expect(completeProfile({}, form())).rejects.toThrow("NEXT_REDIRECT:/inicio");
    expect(db.rpc).toHaveBeenCalledWith("complete_own_profile", {
      p_username: "ana_23",
      p_country: "CO",
      p_birth_date: yearsAgo(30),
      p_terms: true,
      p_privacy: true,
    });
  });

  test("no pide correo ni contraseña, pero sí valida el resto como el registro", async () => {
    db.country = null;
    const state = await completeProfile({}, form({ username: "a", country: "XX", birthDate: yearsAgo(10), terms: "", privacy: "" }));
    expect(Object.keys(state.fieldErrors ?? {}).sort()).toEqual(["country", "privacy", "terms", "username"]);
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("exige la mayoría de edad del país elegido", async () => {
    const state = await completeProfile({}, form({ birthDate: yearsAgo(17) }));
    expect(state.fieldErrors?.birthDate).toBe("Debes tener al menos 18 años, la mayoría de edad en Colombia.");
  });

  test("un nombre de usuario en uso no crea el perfil", async () => {
    db.rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await completeProfile({}, form())).toEqual({ fieldErrors: { username: "Ese nombre de usuario ya está en uso. Prueba con otro." } });
    expect(db.rpc).toHaveBeenCalledTimes(1);
  });

  test("si el perfil ya existía (otra pestaña lo completó) lleva a /inicio", async () => {
    db.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: null, error: { code: "23505" } });
    db.profile = { id: "u1" };
    await expect(completeProfile({}, form())).rejects.toThrow("NEXT_REDIRECT:/inicio");
  });

  test("si el nombre se ocupó justo antes de guardar, lo informa", async () => {
    db.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: null, error: { code: "23505" } });
    expect(await completeProfile({}, form())).toEqual({ fieldErrors: { username: "Ese nombre de usuario ya está en uso. Prueba con otro." } });
  });

  test("sin sesión lleva a ingresar", async () => {
    db.userId = undefined;
    await expect(completeProfile({}, form())).rejects.toThrow("NEXT_REDIRECT:/ingresar");
  });
});

describe("discardIncompleteAccount (Usar otra cuenta)", () => {
  test("sin perfil, borra la cuenta de Google sin terminar, cierra la sesión y lleva a la raíz", async () => {
    await expect(discardIncompleteAccount()).rejects.toThrow("NEXT_REDIRECT:/");
    expect(db.deleteUser).toHaveBeenCalledWith("u1");
    expect(db.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  test("con perfil no borra nada: solo cierra la sesión", async () => {
    db.profile = { id: "u1" };
    await expect(discardIncompleteAccount()).rejects.toThrow("NEXT_REDIRECT:/");
    expect(db.deleteUser).not.toHaveBeenCalled();
    expect(db.signOut).toHaveBeenCalled();
  });

  test("si no se puede borrar, igual cierra la sesión", async () => {
    db.deleteUser.mockResolvedValue({ error: { message: "x" } });
    await expect(discardIncompleteAccount()).rejects.toThrow("NEXT_REDIRECT:/");
    expect(db.signOut).toHaveBeenCalled();
  });
});
