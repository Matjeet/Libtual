import { describe, expect, test } from "vitest";
import { appUrl, inheritsUnconfirmedAccount } from "./google-auth";

const identity = (provider: string, created_at: string) => ({ provider, created_at }) as never;

describe("inheritsUnconfirmedAccount", () => {
  test("el perfil completado tras ingresar con Google es posterior a la identidad: no hereda nada", () => {
    const user = { identities: [identity("google", "2026-12-07T10:00:00Z")] };
    expect(inheritsUnconfirmedAccount(user, "2026-12-07T10:02:00Z")).toBe(false);
  });

  test("un perfil anterior a la identidad de Google sin identidad de correo viene de un registro sin confirmar", () => {
    const user = { identities: [identity("google", "2026-12-07T10:00:00Z")] };
    expect(inheritsUnconfirmedAccount(user, "2026-12-01T08:00:00Z")).toBe(true);
  });

  test("una cuenta con correo confirmado que suma Google conserva su identidad de correo: es suya", () => {
    const user = { identities: [identity("email", "2026-12-01T08:00:00Z"), identity("google", "2026-12-07T10:00:00Z")] };
    expect(inheritsUnconfirmedAccount(user, "2026-12-01T08:00:00Z")).toBe(false);
  });

  test("sin identidades no se marca", () => {
    expect(inheritsUnconfirmedAccount({ identities: undefined }, "2026-12-01T08:00:00Z")).toBe(false);
  });
});

describe("appUrl", () => {
  test("usa el host que pidió el navegador, no el del servidor", () => {
    const request = new Request("http://0.0.0.0:3000/auth/google", { headers: { host: "localhost:3000" } });
    expect(appUrl(request, "/auth/callback").href).toBe("http://localhost:3000/auth/callback");
  });

  test("sin cabecera host, se queda con la URL de la petición", () => {
    expect(appUrl(new Request("https://libtual.com/auth/google"), "/inicio").href).toBe("https://libtual.com/inicio");
  });
});
