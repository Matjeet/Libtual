import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { sendEmail } from "@/lib/email";

// Códigos de 6 dígitos enviados al correo: confirmar el correo, eliminar la cuenta y recuperar la contraseña. Solo para
// el servidor: los códigos viven en email_otps, que solo se lee con el cliente admin (clave secreta).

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

// Guarda un código nuevo para el usuario (reemplaza el anterior, sea cual sea su propósito). Antes revisa que ningún
// registro lo tenga; si existe, genera otro. Devuelve el código, o null si no pudo guardarlo.
export async function issueCode(admin: SupabaseClient, userId: string, purpose: CodePurpose, now = new Date()): Promise<string | null> {
  for (let i = 0; i < ISSUE_TRIES; i++) {
    const code = generateCode();
    const { data: taken, error: readError } = await admin.from("email_otps").select("user_id").eq("code", code).maybeSingle();
    if (readError) return null;
    if (taken) continue;

    const expiresAt = new Date(now.getTime() + CODE_MINUTES * 60_000);
    const { error } = await admin
      .from("email_otps")
      // token_hash en nulo: un código nuevo invalida el permiso para elegir la contraseña nueva que hubiera.
      .upsert({
        user_id: userId,
        code,
        attempts: 0,
        created_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
        purpose,
        token_hash: null,
      });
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

// Para qué es el código: confirmar el correo al registrarse, eliminar la cuenta (quien ingresa con Google no tiene
// contraseña para confirmarlo) o recuperar la contraseña.
export type CodePurpose = "verify" | "delete" | "recovery";
// Texto del correo: el de cada propósito, más "change" (cambiar la contraseña con sesión, que usa el propósito recovery).
export type EmailText = CodePurpose | "change";

const EMAIL_TEXTS: Record<EmailText, { subject: string; title: string; intro: string; ignore: string }> = {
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
  recovery: {
    subject: "Código para recuperar tu contraseña - Libtual",
    title: "Recupera tu contraseña",
    intro: "Usa este código para elegir una contraseña nueva:",
    ignore: "Si no pediste cambiar tu contraseña, ignora este correo: tu contraseña sigue igual.",
  },
  change: {
    subject: "Código para cambiar tu contraseña - Libtual",
    title: "Cambia tu contraseña",
    intro: "Usa este código para cambiar tu contraseña:",
    ignore: "Si no pediste cambiar tu contraseña, ignora este correo y considera cambiarla: alguien pudo entrar a tu cuenta.",
  },
};

export function codeEmail(code: string, text: EmailText = "verify") {
  const c = EMAIL_COLORS;
  const t = EMAIL_TEXTS[text];
  return {
    subject: t.subject,
    text: `${t.intro} ${code}

Vence en ${CODE_MINUTES} minutos.

${t.ignore}`,
    html: emailHtml(
      t.subject,
      t.title,
      `<p style="margin:0;font-size:16px;line-height:24px;color:${c.ink};">${t.intro}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
        <tr><td style="background-color:${c.primary};border-radius:12px;padding:12px 24px;font-size:36px;line-height:44px;font-weight:bold;letter-spacing:8px;color:${c.primaryForeground};">${code}</td></tr>
      </table>
      <p style="margin:0 0 24px;font-size:16px;line-height:24px;color:${c.ink};">Vence en ${CODE_MINUTES} minutos.</p>`,
      t.ignore,
    ),
  };
}

// Aviso para quien pide recuperar la contraseña de una cuenta que solo usa Google: no tiene contraseña que recuperar.
export function accountUsesGoogleEmail() {
  const c = EMAIL_COLORS;
  const subject = "Cómo ingresar a Libtual";
  const body =
    "Pediste recuperar tu contraseña, pero tu cuenta de Libtual usa Google para ingresar y no tiene contraseña.";
  const ignore = "Si no lo pediste tú, ignora este correo.";
  return {
    subject,
    text: `${body} Entra en libtual.com/ingresar y elige "Continuar con Google".

${ignore}`,
    html: emailHtml(
      subject,
      "Tu cuenta usa Google",
      `<p style="margin:0 0 24px;font-size:16px;line-height:24px;color:${c.ink};">${body} Entra en libtual.com/ingresar y elige <strong>Continuar con Google</strong>.</p>`,
      ignore,
    ),
  };
}

// Plantilla común de los correos. Tablas y estilos en línea: es lo que respetan todos los clientes de correo.
function emailHtml(subject: string, title: string, body: string, ignore: string) {
  const c = EMAIL_COLORS;
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:${c.background};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${c.background};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;font-family:Arial,Helvetica,sans-serif;color:${c.ink};">
    <tr><td style="background-color:${c.header};border-bottom:2px solid ${c.accent};border-radius:16px 16px 0 0;padding:16px 24px;font-size:22px;font-weight:bold;color:${c.ink};">Libtual</td></tr>
    <tr><td style="background-color:${c.card};border-radius:0 0 16px 16px;padding:32px 24px;">
      <h1 style="margin:0 0 12px;font-size:24px;line-height:32px;color:${c.ink};">${title}</h1>
      ${body}
      <p style="margin:0;padding-top:16px;border-top:1px solid ${c.accent};font-size:14px;line-height:20px;color:${c.ink};">${ignore}</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

// Genera, guarda y envía un código. Devuelve si el correo salió. Si no salió, el código se borra: así no cuenta la
// espera para pedir otro.
export async function issueAndSendCode(
  admin: SupabaseClient,
  userId: string,
  email: string,
  purpose: CodePurpose,
  text: EmailText = purpose,
): Promise<boolean> {
  const code = await issueCode(admin, userId, purpose);
  if (code === null) return false;
  if (await sendEmail({ to: email, ...codeEmail(code, text) })) return true;
  await deleteCode(admin, userId);
  return false;
}

export type CodeCheck = "ok" | "wrong" | "expired" | "locked" | "missing" | "error";

// Revisa el código escrito. Cada revisión gasta un intento; al llegar a MAX_ATTEMPTS hay que pedir otro código.
// El intento se suma en la base antes de comparar y en un solo paso (use_code_attempt): así muchos intentos en
// paralelo no pueden contar como uno solo.
// Con "ok" la fila se conserva: se borra después de confirmar el correo, para no perder el código si eso falla.
// Un código pedido para otra cosa cuenta como si no hubiera código (y no suma intentos).
export async function checkCode(
  admin: SupabaseClient,
  userId: string,
  input: string,
  purpose: CodePurpose,
  now = new Date(),
): Promise<CodeCheck> {
  const { data, error } = await admin.rpc("use_code_attempt", { p_user: userId, p_purpose: purpose, p_max: MAX_ATTEMPTS });
  if (error) return "error";
  const attempt = (data as { code: string; attempts: number; expires_at: string }[] | null)?.[0];

  if (!attempt) {
    // No quedaba intento: o no hay código para esto, o ya se gastaron los intentos.
    const { data: current, error: readError } = await admin
      .from("email_otps")
      .select("attempts, purpose")
      .eq("user_id", userId)
      .maybeSingle();
    if (readError) return "error";
    return current?.purpose === purpose ? "locked" : "missing";
  }
  if (new Date(attempt.expires_at) <= now) return "expired";
  if (attempt.code === input) return "ok";
  return attempt.attempts >= MAX_ATTEMPTS ? "locked" : "wrong";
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
