// Datos del responsable de Libtual, compartidos por los términos y la política de privacidad.
export const LEGAL_OWNER = "Mateo Velásquez Morales";
export const LEGAL_EMAIL = "contacto@libtual.com";

// Versión vigente de cada documento: la misma que tiene is_current en terms_versions y privacy_versions de la base de
// datos, que es la que el registro guarda como aceptada. Al cambiar un documento se suben las dos juntas.
// La fecha (YYYY-MM-DD) es la de su última actualización, la que se muestra en la página.
export const TERMS_VERSION = "1.1";
export const TERMS_UPDATED = "2026-12-10";
export const PRIVACY_VERSION = "2.0";
export const PRIVACY_UPDATED = "2026-12-10";

// Enlaces a los documentos legales: el pie de página (sin sesión) y el menú legal del header (con sesión).
export const LEGAL_PAGES = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Política de privacidad" },
] as const;

// La versión aceptada de un documento, embebida desde profiles (terms_versions / privacy_versions). PostgREST la
// devuelve como objeto; sin tipos generados de la base, TypeScript la ve como lista: se aceptan las dos formas.
type AcceptedVersion = { is_current: boolean } | { is_current: boolean }[] | null;
const isCurrent = (version: AcceptedVersion) => (Array.isArray(version) ? version[0] : version)?.is_current === true;

// Los documentos que el modal de /inicio pide aceptar de nuevo.
export type LegalDocs = { terms: boolean; privacy: boolean };

// Qué documentos cambiaron desde que el usuario los aceptó (su versión aceptada ya no es la vigente). Solo se usa con
// must_accept_legal activo: si ninguno cambió, se piden los dos para no mostrar un modal vacío.
export function changedLegalDocs(profile: { terms_versions: AcceptedVersion; privacy_versions: AcceptedVersion }): LegalDocs {
  const terms = !isCurrent(profile.terms_versions);
  const privacy = !isCurrent(profile.privacy_versions);
  return terms || privacy ? { terms, privacy } : { terms: true, privacy: true };
}

// Si el usuario aceptó las versiones vigentes de los dos documentos. Si no, /inicio lo lleva a /aceptar-documentos.
export function acceptedCurrentLegal(profile: { terms_versions: AcceptedVersion; privacy_versions: AcceptedVersion }) {
  return isCurrent(profile.terms_versions) && isCurrent(profile.privacy_versions);
}
