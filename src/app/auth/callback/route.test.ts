// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { GET } from "./route";

const db = vi.hoisted(() => ({
  exchange: vi.fn(),
  signOut: vi.fn(),
  deleteUser: vi.fn(),
  profile: null as { created_at: string } | null,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession: db.exchange, signOut: db.signOut } }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: db.profile }) }) }) }),
    auth: { admin: { deleteUser: db.deleteUser } },
  }),
}));

const GOOGLE_AT = "2026-12-07T10:00:00Z";
const user = { id: "u1", identities: [{ provider: "google", created_at: GOOGLE_AT }] };
const call = (query = "?code=abc") => GET(new NextRequest(`http://localhost:3000/auth/callback${query}`));
const location = (response: Response) => new URL(response.headers.get("location")!).pathname + new URL(response.headers.get("location")!).search;

beforeEach(() => {
  db.exchange.mockReset().mockResolvedValue({ data: { user }, error: null });
  db.signOut.mockReset().mockResolvedValue({ error: null });
  db.deleteUser.mockReset().mockResolvedValue({ error: null });
  db.profile = null;
});

describe("/auth/callback", () => {
  test("sin código (canceló en Google) vuelve a ingresar con el aviso", async () => {
    expect(location(await call(""))).toBe("/ingresar?error=google");
    expect(db.exchange).not.toHaveBeenCalled();
  });

  test("si el código no sirve vuelve a ingresar con el aviso", async () => {
    db.exchange.mockResolvedValue({ data: { user: null }, error: { message: "invalid" } });
    expect(location(await call())).toBe("/ingresar?error=google");
  });

  test("el primer ingreso (sin perfil) lleva a completar el perfil", async () => {
    expect(location(await call())).toBe("/completar-perfil");
    expect(db.exchange).toHaveBeenCalledWith("abc");
  });

  test("con perfil lleva a /inicio", async () => {
    db.profile = { created_at: "2026-12-07T10:05:00Z" };
    expect(location(await call())).toBe("/inicio");
    expect(db.deleteUser).not.toHaveBeenCalled();
  });

  test("si heredó un registro sin confirmar con su correo, lo borra y vuelve a empezar con Google", async () => {
    db.profile = { created_at: "2026-12-01T08:00:00Z" };
    expect(location(await call())).toBe("/auth/google");
    expect(db.deleteUser).toHaveBeenCalledWith("u1");
    expect(db.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  test("si no puede borrarlo, cierra la sesión y no deja entrar", async () => {
    db.profile = { created_at: "2026-12-01T08:00:00Z" };
    db.deleteUser.mockResolvedValue({ error: { message: "fail" } });
    expect(location(await call())).toBe("/ingresar?error=google");
    expect(db.signOut).toHaveBeenCalled();
  });
});
