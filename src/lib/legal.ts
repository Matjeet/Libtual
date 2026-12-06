// Datos del responsable de Libtual, compartidos por los términos y la política de privacidad.
export const LEGAL_OWNER = "Mateo Velásquez Morales";
export const LEGAL_EMAIL = "contacto@libtual.com";

// Versión vigente de los términos: la fecha de su última actualización (se guarda al aceptarlos en el registro).
export const TERMS_VERSION = "2026-12-05";
export const PRIVACY_VERSION = "2026-12-05";

// Enlaces a los documentos legales: el pie de página (sin sesión) y el menú legal del header (con sesión).
export const LEGAL_PAGES = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Política de privacidad" },
] as const;
