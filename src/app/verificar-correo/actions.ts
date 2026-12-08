"use server";

import { redirect } from "next/navigation";
import {
  checkCode,
  clearPendingUser,
  codeExpiresAt,
  deleteCode,
  getPendingUser,
  issueAndSendCode,
  resendWait,
  type CodeCheck,
} from "@/lib/email-verification";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type VerifyState = { error?: string };
// expiresAt: vencimiento del código nuevo, para reiniciar el contador.
export type ResendState = { message?: string; error?: string; expiresAt?: string | null };

const CHECK_ERRORS: Record<Exclude<CodeCheck, "ok">, string> = {
  wrong: "El código no es correcto.",
  expired: "El código venció. Pide uno nuevo.",
  locked: "Hiciste demasiados intentos. Pide un código nuevo.",
  missing: "No tienes un código activo. Pide uno nuevo.",
  error: "No pudimos revisar el código. Intenta de nuevo.",
};

export async function verifyEmail(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{6}$/.test(code)) return { error: "Escribe los 6 dígitos del código." };

  const userId = await getPendingUser();
  if (!userId) redirect("/ingresar");

  const admin = createAdminClient();
  const result = await checkCode(admin, userId, code, "verify");
  if (result !== "ok") return { error: CHECK_ERRORS[result] };

  const { data, error } = await admin.auth.admin.updateUserById(userId, { email_confirm: true });
  if (error || !data.user.email) return { error: "No pudimos confirmar tu correo. Intenta de nuevo." };
  // El código ya se usó: se borra.
  await deleteCode(admin, userId);
  await clearPendingUser();

  // Inicia la sesión sin pedir otra vez la contraseña: un enlace mágico que se genera (no se envía) y se canjea aquí.
  const { data: link } = await admin.auth.admin.generateLink({ type: "magiclink", email: data.user.email });
  const tokenHash = link.properties?.hashed_token;
  const supabase = await createClient();
  const signedIn = tokenHash && !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" })).error;
  // Si la sesión falla, el correo ya quedó confirmado: basta con ingresar.
  redirect(signedIn ? "/inicio" : "/ingresar");
}

// useActionState le pasa el estado anterior y el FormData; no necesita ninguno.
export async function resendCode(): Promise<ResendState> {
  const userId = await getPendingUser();
  if (!userId) redirect("/ingresar");

  const admin = createAdminClient();
  const wait = await resendWait(admin, userId);
  if (wait > 0) return { error: `Espera ${wait} segundos para pedir otro código.` };

  const { data } = await admin.auth.admin.getUserById(userId);
  const sent = Boolean(data.user?.email) && (await issueAndSendCode(admin, userId, data.user!.email!, "verify"));
  if (!sent) return { error: "No pudimos enviar el código. Intenta de nuevo." };
  return { message: "Te enviamos un código nuevo.", expiresAt: await codeExpiresAt(admin, userId) };
}
