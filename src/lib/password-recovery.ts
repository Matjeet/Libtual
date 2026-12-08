import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { sendEmail } from "@/lib/email";
import { accountUsesGoogleEmail, issueAndSendCode, RESEND_SECONDS, resendWait } from "@/lib/email-verification";

// Recuperación de contraseña. Solo para el servidor: usa el cliente admin (clave secreta) y funciones SQL que solo
// puede ejecutar service_role (supabase/migrations/20261208000000_password_recovery.sql).

// Cookie con el permiso para elegir la contraseña nueva después de escribir el código correcto.
const RECOVERY_COOKIE = "libtual_recuperacion";
// 32 bytes en base64url, sin relleno.
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export type RecoveryAccount = { id: string; hasPassword: boolean; confirmed: boolean };

export async function findRecoveryAccount(admin: SupabaseClient, email: string): Promise<RecoveryAccount | null> {
  const { data, error } = await admin.rpc("recovery_account", { p_email: email });
  const row = (data as { id: string; has_password: boolean; confirmed: boolean }[] | null)?.[0];
  if (error || !row) return null;
  return { id: row.id, hasPassword: row.has_password, confirmed: row.confirmed };
}

// Pedidos de recuperación que se atienden por cuenta en 24 horas. Con 5 intentos por código, deja probar como mucho 50
// códigos al día: adivinar uno de un millón es inviable. También evita llenar de correos el buzón de alguien.
export const RECOVERY_DAILY_LIMIT = 10;

// Envía lo que corresponda según la cuenta: el código a quien tiene contraseña, un aviso a quien solo usa Google y
// nada si no hay cuenta. Se ejecuta después de responder, así que nunca lanza errores: un fallo solo significa que no
// llegó el correo, y la persona puede pedir otro.
export async function sendRecovery(admin: SupabaseClient, email: string, now = new Date()): Promise<void> {
  try {
    const account = await findRecoveryAccount(admin, email);
    if (!account) return;

    // Un código de otro propósito pedido hace menos de 60 s también hace esperar.
    if (account.hasPassword && (await resendWait(admin, account.id, now)) > 0) return;

    // La espera de 60 s y el tope diario se revisan y se guardan en un solo paso en la base (claim_recovery_request),
    // así que pedidos en paralelo no pueden pasar todos. Van en recovery_requests y no en email_otps: el aviso a una
    // cuenta que solo usa Google no debe reemplazar un código para eliminar la cuenta.
    const { data: claimed, error } = await admin.rpc("claim_recovery_request", {
      p_user: account.id,
      p_wait_seconds: RESEND_SECONDS,
      p_daily_limit: RECOVERY_DAILY_LIMIT,
    });
    if (error || claimed !== true) return;

    if (account.hasPassword) await issueAndSendCode(admin, account.id, email, "recovery");
    else await sendEmail({ to: email, ...accountUsesGoogleEmail() });
  } catch {
    // Nada que hacer: la respuesta ya salió y no puede delatar si la cuenta existe.
  }
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Crea el permiso para elegir la contraseña nueva. En la base solo queda su hash; el token va en la cookie.
export async function createRecoveryToken(admin: SupabaseClient, userId: string): Promise<string | null> {
  const token = randomBytes(32).toString("base64url");
  const { error } = await admin.from("email_otps").update({ token_hash: hashToken(token) }).eq("user_id", userId);
  return error ? null : token;
}

export async function recoveryUserFromToken(
  admin: SupabaseClient,
  token: string,
  now = new Date(),
): Promise<{ userId: string; email: string } | null> {
  const { data, error } = await admin
    .from("email_otps")
    .select("user_id, purpose, expires_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (error || !data || data.purpose !== "recovery" || new Date(data.expires_at) <= now) return null;

  const { data: user } = await admin.auth.admin.getUserById(data.user_id);
  const email = user?.user?.email;
  return email ? { userId: data.user_id, email } : null;
}

export async function setRecoveryCookie(token: string, expiresAt: string) {
  (await cookies()).set(RECOVERY_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
}

// La cookie la puede editar el navegador: solo se acepta con la forma del token.
export async function getRecoveryToken(): Promise<string | null> {
  const value = (await cookies()).get(RECOVERY_COOKIE)?.value;
  return value && TOKEN.test(value) ? value : null;
}

export async function clearRecoveryCookie() {
  (await cookies()).delete(RECOVERY_COOKIE);
}

// Cierra todas las sesiones del usuario (también la de quien le hubiera robado la sesión).
export async function revokeSessions(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { error } = await admin.rpc("revoke_user_sessions", { p_user: userId });
  return !error;
}

// Un solo mensaje para cualquier fallo al revisar el código, para no revelar si el correo tiene cuenta.
export const RECOVERY_CODE_ERROR = "El código no es correcto o ya no sirve. Revísalo o pide uno nuevo.";
