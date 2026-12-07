import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { Footer } from "./Footer";

// Supabase simulado: cada test define si hay sesión.
const db = vi.hoisted(() => ({ userId: undefined as string | undefined }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: db.userId ? { claims: { sub: db.userId } } : null }) },
  }),
}));

beforeEach(() => {
  db.userId = undefined;
});

describe("Footer", () => {
  test("sin sesión enlaza los términos y la privacidad", async () => {
    render(await Footer());
    expect(screen.getByRole("link", { name: "Términos y condiciones" })).toHaveAttribute("href", "/terminos");
    expect(screen.getByRole("link", { name: "Política de privacidad" })).toHaveAttribute("href", "/privacidad");
  });

  test("muestra la marca con el aviso de derechos reservados", async () => {
    render(await Footer());
    expect(screen.getByText("Libtual")).toBeInTheDocument();
    expect(screen.getByText("Todos los derechos reservados")).toBeInTheDocument();
  });

  test("con sesión no se muestra", async () => {
    db.userId = "user-1";
    expect(await Footer()).toBeNull();
  });
});
