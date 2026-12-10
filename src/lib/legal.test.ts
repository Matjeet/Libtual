import { describe, expect, test } from "vitest";
import { acceptedCurrentLegal } from "./legal";

describe("acceptedCurrentLegal", () => {
  test("solo es verdadero si las dos versiones aceptadas son las vigentes", () => {
    expect(acceptedCurrentLegal({ terms_versions: { is_current: true }, privacy_versions: { is_current: true } })).toBe(true);
    expect(acceptedCurrentLegal({ terms_versions: { is_current: true }, privacy_versions: { is_current: false } })).toBe(false);
    expect(acceptedCurrentLegal({ terms_versions: { is_current: false }, privacy_versions: { is_current: true } })).toBe(false);
  });

  test("sin versión embebida (o como lista) no falla", () => {
    expect(acceptedCurrentLegal({ terms_versions: null, privacy_versions: { is_current: true } })).toBe(false);
    expect(acceptedCurrentLegal({ terms_versions: [{ is_current: true }], privacy_versions: [{ is_current: true }] })).toBe(true);
  });
});
