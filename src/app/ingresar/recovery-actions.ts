"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { checkCode, CODE_MINUTES, codeExpiresAt } from "@/lib/email-verification";
import {
  createRecoveryToken,
  findRecoveryAccount,
  RECOVERY_CODE_ERROR,
  sendRecovery,
  setRecoveryCookie,
} from "@/lib/password-recovery";
import { emailError } from "@/lib/registration";
import { createAdminClient } from "@/lib/supabase/admin";

const GENERAL_ERROR = "No pudimos revisar el código. Intenta de nuevo.";

// Pide un código para recuperar la contraseña. Responde lo mismo haya cuenta o no: la búsqueda y el envío se hacen
// después de responder, para que ni la respuesta ni su tiempo revelen si el correo tiene cuenta.
export async function requestRecoveryCode(email: string): Promise<{ error?: string; expiresAt?: string }> {
  const normalized = email.trim().toLowerCase();
  const error = emailError(normalized);
  if (error) return { error };

  after(() => sendRecovery(createAdminClient(), normalized));
  return { expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000).toISOString() };
}

// Revisa el código. Con el código correcto, una cuenta sin confirmar se borra (pudo crearla otra persona con un
// correo ajeno) y una confirmada recibe el permiso para elegir la contraseña nueva.
export async function verifyRecoveryCode(email: string, code: string): Promise<{ error?: string }> {
  if (!/^\d{6}$/.test(code)) return { error: "Escribe los 6 dígitos del código." };

  const admin = createAdminClient();
  const account = await findRecoveryAccount(admin, email.trim().toLowerCase());
  if (!account?.hasPassword) return { error: RECOVERY_CODE_ERROR };
  if ((await checkCode(admin, account.id, code, "recovery")) !== "ok") return { error: RECOVERY_CODE_ERROR };

  if (!account.confirmed) {
    // Borra en cascada el perfil, los libros, los cuadros y el código.
    const { error } = await admin.auth.admin.deleteUser(account.id);
    if (error) return { error: GENERAL_ERROR };
    redirect("/registro?aviso=sin-confirmar");
  }

  const token = await createRecoveryToken(admin, account.id);
  const expiresAt = token && (await codeExpiresAt(admin, account.id));
  if (!token || !expiresAt) return { error: GENERAL_ERROR };
  await setRecoveryCookie(token, expiresAt);
  redirect("/nueva-contrasena");
}
