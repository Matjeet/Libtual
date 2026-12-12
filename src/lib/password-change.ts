"use server";

import { checkCode, codeExpiresAt, issueAndSendCode, RESEND_SECONDS } from "@/lib/email-verification";
import { createRecoveryToken, findRecoveryAccount, RECOVERY_DAILY_LIMIT, setRecoveryCookie } from "@/lib/password-recovery";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Cambiar la contraseña con la sesión abierta: mismo código (propósito recovery), mismo permiso en cookie y misma
// acción para guardar (setNewPassword) que la recuperación; solo cambia que el correo sale de la sesión.

const SESSION_ENDED = "Tu sesión terminó. Vuelve a ingresar.";
const CHECK_ERROR = "No pudimos revisar el código. Intenta de nuevo.";

async function sessionUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  const email = data?.claims?.email;
  return userId && email ? { userId, email: String(email) } : null;
}

// wait: segundos que faltan para poder pedir otro código (el modal los muestra en "Pide un código nuevo").
export async function sendChangeCode(): Promise<{ sent?: true; wait?: number; error?: string; expiresAt?: string }> {
  const user = await sessionUser();
  if (!user) return { error: SESSION_ENDED };

  const admin = createAdminClient();
  const account = await findRecoveryAccount(admin, user.email);
  if (!account?.hasPassword || account.id !== user.userId) return { error: "Tu cuenta no tiene contraseña." };

  // Comparte con la recuperación la espera de 60 s y el tope diario, reservados de forma atómica.
  const { data: claimed, error } = await admin.rpc("claim_recovery_request", {
    p_user: user.userId,
    p_wait_seconds: RESEND_SECONDS,
    p_daily_limit: RECOVERY_DAILY_LIMIT,
  });
  if (error) return { error: "No pudimos enviar el código. Intenta de nuevo en un momento." };
  if (claimed !== true) {
    // La espera se mide con el último pedido (lo que usa la reserva), no con el código: si el envío falló, el código
    // se borró pero el pedido cuenta igual.
    const { data: last, error: readError } = await admin.from("recovery_requests").select("sent_at").eq("user_id", user.userId).maybeSingle();
    if (readError || !last) return { error: "No pudimos enviar el código. Intenta de nuevo en un momento." };
    const wait = Math.ceil(RESEND_SECONDS - (Date.now() - new Date(last.sent_at).getTime()) / 1000);
    if (wait <= 0) return { error: "Ya pediste muchos códigos hoy. Intenta de nuevo mañana." };
    // Con un código vigente no es un error: se usa ese (por ejemplo, al cerrar y volver a abrir el modal).
    const expiresAt = await codeExpiresAt(admin, user.userId);
    return expiresAt ? { wait, expiresAt } : { wait, error: `Espera ${wait} segundos para pedir otro código.` };
  }

  if (!(await issueAndSendCode(admin, user.userId, user.email, "recovery", "change"))) {
    return { error: "No pudimos enviar el código. Intenta de nuevo en un momento." };
  }
  return { sent: true, expiresAt: (await codeExpiresAt(admin, user.userId)) ?? undefined };
}

const CODE_ERRORS = {
  wrong: "El código no es correcto.",
  expired: "El código venció. Pide uno nuevo.",
  locked: "Demasiados intentos con este código. Pide uno nuevo.",
  missing: "Pide un código nuevo.",
  error: CHECK_ERROR,
} as const;

// Con el código correcto guarda el permiso en la cookie; el modal muestra entonces el formulario de setNewPassword.
export async function verifyChangeCode(code: string): Promise<{ ok?: true; error?: string }> {
  if (!/^\d{6}$/.test(code)) return { error: "Escribe los 6 dígitos del código." };
  const user = await sessionUser();
  if (!user) return { error: SESSION_ENDED };

  const admin = createAdminClient();
  const check = await checkCode(admin, user.userId, code, "recovery");
  if (check !== "ok") return { error: CODE_ERRORS[check] };

  const token = await createRecoveryToken(admin, user.userId);
  const expiresAt = token && (await codeExpiresAt(admin, user.userId));
  if (!token || !expiresAt) return { error: CHECK_ERROR };
  await setRecoveryCookie(token, expiresAt);
  return { ok: true };
}
