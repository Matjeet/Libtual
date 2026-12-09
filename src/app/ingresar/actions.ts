"use server";

import { redirect } from "next/navigation";
import { issueAndSendCode, resendWait, setPendingUser } from "@/lib/email-verification";
import { validateLogin, type LoginField, type LoginValues } from "@/lib/login";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type LoginState = {
  error?: string;
  fieldErrors?: Partial<Record<LoginField, string>>;
};

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const values: LoginValues = {
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  };

  const fieldErrors = validateLogin(values);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(values);

  if (error) {
    // No se indica cuál de los dos datos falló, para no revelar qué correos tienen cuenta.
    if (error.code === "invalid_credentials") return { error: "El correo o la contraseña no son correctos." };
    // Supabase solo responde esto con la contraseña correcta: se puede seguir con la confirmación del correo.
    if (error.code === "email_not_confirmed") return continueVerification(values.email);
    if (error.code === "over_request_rate_limit") return { error: "Demasiados intentos. Espera un momento y vuelve a intentarlo." };
    return { error: "No pudimos iniciar sesión. Intenta de nuevo." };
  }

  redirect("/inicio");
}

// Cuenta sin confirmar: envía un código nuevo (si el último ya se puede reemplazar) y lleva a escribirlo.
async function continueVerification(email: string): Promise<LoginState> {
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!profile) return { error: "Confirma tu correo antes de ingresar." };

  if ((await resendWait(admin, profile.id)) === 0) await issueAndSendCode(admin, profile.id, email, "verify");
  await setPendingUser(profile.id);
  redirect("/verificar-correo");
}
