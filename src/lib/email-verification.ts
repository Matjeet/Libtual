import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { sendEmail } from "@/lib/email";

// Confirmación del correo con un código de 6 dígitos (registro con correo y contraseña). Solo para el servidor: los
// códigos viven en email_otps, que solo se lee con el cliente admin (clave secreta).

export const CODE_MINUTES = 15;
export const MAX_ATTEMPTS = 5;
export const RESEND_SECONDS = 60;
// Cookie con el id del usuario que está confirmando su correo (todavía no tiene sesión).
const PENDING_COOKIE = "libtual_verificacion";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Con un millón de códigos posibles, repetir 10 veces seguidas es prácticamente imposible.
const ISSUE_TRIES = 10;

export function generateCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

// Guarda un código nuevo para el usuario (reemplaza el anterior). Antes revisa que ningún registro lo tenga; si existe,
// genera otro. Devuelve el código, o null si no pudo guardarlo.
export async function issueCode(admin: SupabaseClient, userId: string, now = new Date()): Promise<string | null> {
  for (let i = 0; i < ISSUE_TRIES; i++) {
    const code = generateCode();
    const { data: taken, error: readError } = await admin.from("email_otps").select("user_id").eq("code", code).maybeSingle();
    if (readError) return null;
    if (taken) continue;

    const expiresAt = new Date(now.getTime() + CODE_MINUTES * 60_000);
    const { error } = await admin
      .from("email_otps")
      .upsert({ user_id: userId, code, attempts: 0, created_at: now.toISOString(), expires_at: expiresAt.toISOString() });
    // 23505: otro registro guardó el mismo código entre la revisión y el guardado; se prueba con otro.
    if (error?.code === "23505") continue;
    return error ? null : code;
  }
  return null;
}

// Colores del tema claro (src/app/globals.css) en hex: los clientes de correo no entienden color-mix ni variables CSS.
const EMAIL_COLORS = {
  background: "#fefdf8",
  card: "#eef2ea",
  header: "#c8d5b9",
  accent: "#68b0ab",
  ink: "#31333b",
  primary: "#696d7d",
  primaryForeground: "#faf3dd",
};

// Para qué es el código: confirmar el correo al registrarse o eliminar la cuenta (quien ingresa con Google no tiene
// contraseña para confirmarlo).
export type CodePurpose = "verify" | "delete";

const EMAIL_TEXTS: Record<CodePurpose, { subject: string; title: string; intro: string; ignore: string }> = {
  verify: {
    subject: "Código de verificación - Libtual",
    title: "Confirma tu correo",
    intro: "Usa este código para terminar de crear tu cuenta:",
    ignore: "Si no creaste una cuenta en Libtual, ignora este correo.",
  },
  delete: {
    subject: "Código para eliminar tu cuenta - Libtual",
    title: "Eliminar tu cuenta",
    intro: "Usa este código para confirmar que quieres eliminar tu cuenta de Libtual:",
    ignore: "Si no pediste eliminar tu cuenta, ignora este correo: tu cuenta sigue igual.",
  },
};

export function codeEmail(code: string, purpose: CodePurpose = "verify") {
  const c = EMAIL_COLORS;
  const t = EMAIL_TEXTS[purpose];
  return {
    subject: t.subject,
    text: `${t.intro} ${code}

Vence en ${CODE_MINUTES} minutos.

${t.ignore}`,
    // Tablas y estilos en línea: es lo que respetan todos los clientes de correo.
    html: `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${t.subject}</title>
</head>
<body style="margin:0;padding:0;background-color:${c.background};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${c.background};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;font-family:Arial,Helvetica,sans-serif;color:${c.ink};">
    <tr><td style="background-color:${c.header};border-bottom:2px solid ${c.accent};border-radius:16px 16px 0 0;padding:16px 24px;font-size:22px;font-weight:bold;color:${c.ink};">Libtual</td></tr>
    <tr><td style="background-color:${c.card};border-radius:0 0 16px 16px;padding:32px 24px;">
      <h1 style="margin:0 0 12px;font-size:24px;line-height:32px;color:${c.ink};">${t.title}</h1>
      <p style="margin:0;font-size:16px;line-height:24px;color:${c.ink};">${t.intro}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
        <tr><td style="background-color:${c.primary};border-radius:12px;padding:12px 24px;font-size:36px;line-height:44px;font-weight:bold;letter-spacing:8px;color:${c.primaryForeground};">${code}</td></tr>
      </table>
      <p style="margin:0 0 24px;font-size:16px;line-height:24px;color:${c.ink};">Vence en ${CODE_MINUTES} minutos.</p>
      <p style="margin:0;padding-top:16px;border-top:1px solid ${c.accent};font-size:14px;line-height:20px;color:${c.ink};">${t.ignore}</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`,
  };
}

// Genera, guarda y envía un código. Devuelve si el correo salió. Si no salió, el código se borra: así no cuenta la
// espera para pedir otro.
export async function issueAndSendCode(admin: SupabaseClient, userId: string, email: string, purpose?: CodePurpose): Promise<boolean> {
  const code = await issueCode(admin, userId);
  if (code === null) return false;
  if (await sendEmail({ to: email, ...codeEmail(code, purpose) })) return true;
  await deleteCode(admin, userId);
  return false;
}

export type CodeCheck = "ok" | "wrong" | "expired" | "locked" | "missing" | "error";

// Revisa el código escrito. Un intento fallido suma uno; al llegar a MAX_ATTEMPTS hay que pedir otro código.
// Con "ok" la fila se conserva: se borra después de confirmar el correo, para no perder el código si eso falla.
export async function checkCode(admin: SupabaseClient, userId: string, input: string, now = new Date()): Promise<CodeCheck> {
  const { data, error } = await admin.from("email_otps").select("code, attempts, expires_at").eq("user_id", userId).maybeSingle();
  if (error) return "error";
  if (!data) return "missing";
  if (data.attempts >= MAX_ATTEMPTS) return "locked";
  if (new Date(data.expires_at) <= now) return "expired";
  if (data.code === input) return "ok";

  // shortcut: leer y sumar no es atómico; intentos en paralelo pueden contar uno solo. Si llega a importar, pasarlo a
  // una función SQL que haga attempts = attempts + 1.
  const attempts = data.attempts + 1;
  await admin.from("email_otps").update({ attempts }).eq("user_id", userId);
  return attempts >= MAX_ATTEMPTS ? "locked" : "wrong";
}

export async function deleteCode(admin: SupabaseClient, userId: string) {
  await admin.from("email_otps").delete().eq("user_id", userId);
}

// Segundos que faltan para poder pedir otro código (0 si ya se puede o si no hay ninguno).
export async function resendWait(admin: SupabaseClient, userId: string, now = new Date()): Promise<number> {
  const { data } = await admin.from("email_otps").select("created_at").eq("user_id", userId).maybeSingle();
  if (!data) return 0;
  const elapsed = (now.getTime() - new Date(data.created_at).getTime()) / 1000;
  return Math.max(0, Math.ceil(RESEND_SECONDS - elapsed));
}

// Cuándo vence el código vigente del usuario (ISO), o null si no tiene ninguno. Lo usa el contador de la página.
export async function codeExpiresAt(admin: SupabaseClient, userId: string): Promise<string | null> {
  const { data } = await admin.from("email_otps").select("expires_at").eq("user_id", userId).maybeSingle();
  return data?.expires_at ?? null;
}

export async function setPendingUser(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(PENDING_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

// La cookie la puede editar el navegador: solo se acepta con forma de uuid.
export async function getPendingUser(): Promise<string | null> {
  const value = (await cookies()).get(PENDING_COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

export async function clearPendingUser() {
  (await cookies()).delete(PENDING_COOKIE);
}
