// Datos del responsable de Libtual, compartidos por los términos y la política de privacidad.
export const LEGAL_OWNER = "Mateo Velásquez Morales";
export const LEGAL_EMAIL = "contacto@libtual.com";

// Versión vigente de cada documento: la misma que tiene is_current en terms_versions y privacy_versions de la base de
// datos, que es la que el registro guarda como aceptada. Al cambiar un documento se suben las dos juntas.
// La fecha (YYYY-MM-DD) es la de su última actualización, la que se muestra en la página.
export const TERMS_VERSION = "1.0";
export const TERMS_UPDATED = "2026-12-07";
export const PRIVACY_VERSION = "1.0";
export const PRIVACY_UPDATED = "2026-12-07";

// Enlaces a los documentos legales: el pie de página (sin sesión) y el menú legal del header (con sesión).
export const LEGAL_PAGES = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Política de privacidad" },
] as const;
