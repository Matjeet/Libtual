// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import { acceptLegal } from "./actions";

// Supabase simulado: sesión y el RPC.
const db = vi.hoisted(() => ({ userId: "u1" as string | undefined, rpc: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: db.userId ? { claims: { sub: db.userId } } : null }) },
    rpc: db.rpc,
  }),
}));

const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect }));

function form(values: Record<string, string> = { terms: "on", privacy: "on" }) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

beforeEach(() => {
  db.userId = "u1";
  db.rpc.mockReset().mockResolvedValue({ data: null, error: null });
});

describe("acceptLegal (server action)", () => {
  test("con las dos casillas guarda la aceptación de las versiones vigentes y lleva a /inicio", async () => {
    await expect(acceptLegal({}, form())).rejects.toThrow("NEXT_REDIRECT:/inicio");
    expect(db.rpc).toHaveBeenCalledWith("accept_current_legal", { p_terms: true, p_privacy: true });
  });

  test("sin una casilla devuelve su error y no guarda nada", async () => {
    const state = await acceptLegal({}, form({ terms: "on" }));
    expect(state.fieldErrors?.privacy).toBeTruthy();
    expect(state.fieldErrors?.terms).toBeUndefined();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("sin sesión lleva al login", async () => {
    db.userId = undefined;
    await expect(acceptLegal({}, form())).rejects.toThrow("NEXT_REDIRECT:/ingresar");
    expect(db.rpc).not.toHaveBeenCalled();
  });

  test("si la base falla devuelve un error general", async () => {
    db.rpc.mockResolvedValue({ data: null, error: { message: "x" } });
    const state = await acceptLegal({}, form());
    expect(state.error).toBeTruthy();
  });
});
