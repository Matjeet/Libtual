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

// Guarda la contraseña nueva de quien escribió el código de recuperación correcto (lo indica la cookie), cierra todas
// sus sesiones y abre una nueva.
export async function setNewPassword(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState> {
  const token = await getRecoveryToken();
  if (!token) redirect("/ingresar");
  const admin = createAdminClient();
  const user = await recoveryUserFromToken(admin, token);
  if (!user) redirect("/ingresar");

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
    console.error(`No se pudieron cerrar las sesiones del usuario ${user.userId} al recuperar su contraseña.`);
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password });
  if (signInError) redirect("/ingresar?aviso=contrasena");
  redirect("/inicio");
}
