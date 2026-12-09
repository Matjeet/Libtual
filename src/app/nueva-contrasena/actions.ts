"use server";

import { redirect } from "next/navigation";
import { deleteCode } from "@/lib/email-verification";
import { clearRecoveryCookie, getRecoveryToken, recoveryUserFromToken, revokeSessions } from "@/lib/password-recovery";
import { confirmPasswordError, validateField } from "@/lib/registration";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type NewPasswordState = {
  error?: string;
  fieldErrors?: Partial<Record<"password" | "confirm", string>>;
};

const PERMISSION_GONE = "El código ya no sirve. Cierra esta ventana y pide uno nuevo.";

// Guarda la contraseña nueva de quien escribió el código correcto (lo indica la cookie), cierra todas sus sesiones y
// abre una nueva. Sirve para recuperarla (sin sesión, en /nueva-contrasena) y para cambiarla (con sesión, en el modal
// del perfil).
export async function setNewPassword(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const sessionUserId = auth?.claims?.sub;

  const token = await getRecoveryToken();
  const admin = createAdminClient();
  const user = token ? await recoveryUserFromToken(admin, token) : null;
  // Sin permiso: en /nueva-contrasena se vuelve al login; en el modal (con sesión) se avisa, porque redirigir al login
  // lo devolvería a /inicio sin decir que la contraseña no cambió.
  if (!user) {
    if (sessionUserId) return { error: PERMISSION_GONE };
    redirect("/ingresar");
  }
  // Un permiso de otra cuenta (quedó de alguien que usó este navegador) no sirve con esta sesión.
  if (sessionUserId && sessionUserId !== user.userId) {
    await clearRecoveryCookie();
    return { error: PERMISSION_GONE };
  }

  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const fieldErrors = Object.fromEntries(
    Object.entries({ password: validateField("password", { password }), confirm: confirmPasswordError(password, confirm) }).filter(
      ([, error]) => error,
    ),
  );
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const { error } = await admin.auth.admin.updateUserById(user.userId, { password });
  if (error) return { error: "No pudimos cambiar tu contraseña. Intenta de nuevo." };

  // El código y la cookie ya cumplieron: un segundo envío vuelve al login.
  await deleteCode(admin, user.userId);
  await clearRecoveryCookie();
  // Si falla, la contraseña ya cambió y no tiene sentido detener el ingreso, pero las otras sesiones siguen abiertas:
  // queda en los logs del servidor para revisarlo.
  if (!(await revokeSessions(admin, user.userId))) {
    console.error(`No se pudieron cerrar las sesiones del usuario ${user.userId} al cambiar su contraseña.`);
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password });
  if (signInError) redirect("/ingresar?aviso=contrasena");
  redirect("/inicio");
}
