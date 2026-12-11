import { describe, expect, test } from "vitest";
import { changedLegalDocs } from "./legal";

const version = (is_current: boolean) => ({ is_current });

describe("changedLegalDocs", () => {
  test("marca solo el documento cuya versión aceptada ya no es la vigente", () => {
    expect(changedLegalDocs({ terms_versions: version(true), privacy_versions: version(false) })).toEqual({ terms: false, privacy: true });
    expect(changedLegalDocs({ terms_versions: version(false), privacy_versions: version(true) })).toEqual({ terms: true, privacy: false });
    expect(changedLegalDocs({ terms_versions: version(false), privacy_versions: version(false) })).toEqual({ terms: true, privacy: true });
  });

  test("si ninguno cambió (no debería pasar con el modal abierto), pide los dos", () => {
    expect(changedLegalDocs({ terms_versions: version(true), privacy_versions: version(true) })).toEqual({ terms: true, privacy: true });
  });

  test("acepta la versión embebida como lista o vacía", () => {
    expect(changedLegalDocs({ terms_versions: [version(true)], privacy_versions: [version(false)] })).toEqual({ terms: false, privacy: true });
    expect(changedLegalDocs({ terms_versions: null, privacy_versions: version(true) })).toEqual({ terms: true, privacy: false });
  });
});
