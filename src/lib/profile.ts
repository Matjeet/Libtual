"use server";

import { refresh } from "next/cache";
import { checkCode, codeExpiresAt, issueAndSendCode, resendWait } from "@/lib/email-verification";
import { usernameError } from "@/lib/registration";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type UsernameResult = { error?: string; username?: string };

const GENERIC_ERROR = "No pudimos actualizar tu nombre de usuario. Intenta de nuevo.";
const TAKEN_ERROR = "Ese nombre de usuario ya está en uso. Prueba con otro.";

// Mismas reglas que el registro, más la disponibilidad en la base de datos.
async function checkNewUsername(raw: string) {
  const username = raw.trim();
  const error = usernameError(username);
  if (error) return { error };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { error: "Tu sesión terminó. Vuelve a ingresar." };

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", userId).maybeSingle();
  if (!profile) return { error: GENERIC_ERROR };
  if (profile.username === username) return { error: "Ese ya es tu nombre de usuario." };

  // La disponibilidad no distingue mayúsculas: cambiar solo mayúsculas del propio nombre no choca con nadie.
  if (profile.username.toLowerCase() !== username.toLowerCase()) {
    const { data: available, error: rpcError } = await supabase.rpc("is_username_available", { p_username: username });
    if (rpcError) return { error: GENERIC_ERROR };
    if (!available) return { error: TAKEN_ERROR };
  }

  return { username, userId, supabase };
}

// Se llama al pulsar Guardar, antes de pedir confirmación.
export async function checkUsername(raw: string): Promise<UsernameResult> {
  const result = await checkNewUsername(raw);
  return "error" in result ? { error: result.error } : { username: result.username };
}

// Se llama al confirmar en el modal. Vuelve a validar: el nombre pudo ocuparse entre ambos pasos.
export async function updateUsername(raw: string): Promise<UsernameResult> {
  const result = await checkNewUsername(raw);
  if ("error" in result) return { error: result.error };
  const { username, userId, supabase } = result;

  const { data, error } = await supabase.from("profiles").update({ username }).eq("id", userId).select("username").maybeSingle();
  // 23505: el índice único lo tomó otra persona justo ahora.
  if (error?.code === "23505") return { error: TAKEN_ERROR };
  if (error || !data) return { error: GENERIC_ERROR };

  refresh();
  return { username: data.username };
}

export type DeleteAccountResult = { error?: string; deleted?: boolean };

// La función de la base de datos verifica la contraseña y elimina la cuenta en un solo paso:
// sin la contraseña correcta no se puede borrar, aunque se llame directamente.
export async function deleteAccount(password: string): Promise<DeleteAccountResult> {
  if (!password) return { error: "Escribe tu contraseña." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return { error: "Tu sesión terminó. Vuelve a ingresar." };

  const { data: deleted, error } = await supabase.rpc("delete_own_account", { p_password: password });
  if (error) return { error: "No pudimos eliminar tu cuenta. Intenta de nuevo." };
  if (!deleted) return { error: "La contraseña no es correcta." };

  // La sesión se cierra después, al salir del modal de despedida: borrar las cookies aquí haría que Next
  // vuelva a renderizar la página actual sin sesión y redirija antes de mostrar la despedida.
  return { deleted: true };
}

const SESSION_ENDED = "Tu sesión terminó. Vuelve a ingresar.";

// Quien ingresó con Google no tiene contraseña: confirma la eliminación con un código que le enviamos al correo.
// Usa la misma tabla que la confirmación del correo (un código por usuario; pedir otro reemplaza el anterior).
// expiresAt: vencimiento del código vigente, para el contador del modal. Si hay que esperar para pedir otro, es el
// del código que ya se envió.
export type SendDeleteCodeResult = { error?: string; sent?: boolean; expiresAt?: string | null };

export async function sendDeleteCode(): Promise<SendDeleteCodeResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  const email = auth?.claims?.email;
  if (!userId || !email) return { error: SESSION_ENDED };

  const admin = createAdminClient();
  const wait = await resendWait(admin, userId);
  if (wait > 0) return { error: `Espera ${wait} segundos para pedir otro código.`, expiresAt: await codeExpiresAt(admin, userId) };
  if (!(await issueAndSendCode(admin, userId, email, "delete"))) {
    return { error: "No pudimos enviar el código. Intenta de nuevo en un momento." };
  }
  return { sent: true, expiresAt: await codeExpiresAt(admin, userId) };
}

const CODE_ERRORS = {
  wrong: "El código no es correcto.",
  expired: "El código venció. Pide uno nuevo.",
  locked: "Demasiados intentos con este código. Pide uno nuevo.",
  missing: "Pide un código nuevo.",
  error: "No pudimos eliminar tu cuenta. Intenta de nuevo.",
} as const;

export async function deleteAccountWithCode(code: string): Promise<DeleteAccountResult> {
  if (!/^\d{6}$/.test(code)) return { error: "Escribe los 6 dígitos del código." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { error: SESSION_ENDED };

  const admin = createAdminClient();
  const result = await checkCode(admin, userId, code, "delete");
  if (result !== "ok") return { error: CODE_ERRORS[result] };

  // Borra el usuario de Auth: el perfil, los libros, los cuadros y el código se borran en cascada.
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { error: CODE_ERRORS.error };
  return { deleted: true };
}
