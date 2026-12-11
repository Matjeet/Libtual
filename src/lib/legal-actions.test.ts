// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { acceptLegal } from "./legal-actions";

// Supabase simulado: sesión y el RPC.
const db = vi.hoisted(() => ({ userId: "u1" as string | undefined, rpc: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: db.userId ? { claims: { sub: db.userId } } : null }) },
    rpc: db.rpc,
  }),
}));

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ refresh }));

const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect }));

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

beforeEach(() => {
  db.userId = "u1";
  db.rpc.mockReset().mockResolvedValue({ data: null, error: null });
  refresh.mockClear();
});

describe("acceptLegal (server action)", () => {
  test("acepta solo el documento que cambió y refresca /inicio para cerrar el modal", async () => {
    const state = await acceptLegal({ terms: false, privacy: true }, {}, form({ privacy: "on" }));
    expect(state).toEqual({});
    expect(db.rpc).toHaveBeenCalledWith("accept_current_legal", { p_terms: false, p_privacy: true });
    expect(refresh).toHaveBeenCalled();
  });

  test("sin la casilla de un documento que cambió devuelve su error y no guarda nada", async () => {
    const state = await acceptLegal({ terms: true, privacy: true }, {}, form({ terms: "on" }));
    expect(state.fieldErrors?.privacy).toBeTruthy();
    expect(state.fieldErrors?.terms).toBeUndefined();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("sin sesión lleva al login", async () => {
    db.userId = undefined;
    await expect(acceptLegal({ terms: true, privacy: false }, {}, form({ terms: "on" }))).rejects.toThrow("NEXT_REDIRECT:/ingresar");
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("si la base falla devuelve un error general y el modal sigue abierto", async () => {
    db.rpc.mockResolvedValue({ data: null, error: { message: "x" } });
    const state = await acceptLegal({ terms: false, privacy: true }, {}, form({ privacy: "on" }));
    expect(state.error).toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
  });
});
