"use server";

import { redirect } from "next/navigation";
import { issueAndSendCode, setPendingUser } from "@/lib/email-verification";
import { validateAll, type Country, type RegisterField, type RegisterValues } from "@/lib/registration";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type RegisterState = {
  error?: string;
  fieldErrors?: Partial<Record<RegisterField, string>>;
};

export async function register(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const read = (key: RegisterField) => String(formData.get(key) ?? "");
  const values: RegisterValues = {
    email: read("email").trim().toLowerCase(),
    password: read("password"),
    username: read("username").trim(),
    country: read("country"),
    birthDate: read("birthDate"),
    terms: read("terms"),
    privacy: read("privacy"),
  };

  const supabase = await createClient();

  // El país y su mayoría de edad salen de la base de datos, nunca del cliente.
  const { data: row } = values.country
    ? await supabase.from("countries").select("code, name, adult_age").eq("code", values.country).maybeSingle()
    : { data: null };
  const country: Country | undefined = row ? { code: row.code, name: row.name, adultAge: row.adult_age } : undefined;

  const fieldErrors = validateAll(values, { country });
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const { data: available, error: rpcError } = await supabase.rpc("is_username_available", { p_username: values.username });
  if (rpcError) return { error: "No pudimos crear tu cuenta. Intenta de nuevo." };
  if (!available) return { fieldErrors: { username: "Ese nombre de usuario ya está en uso. Prueba con otro." } };

  // Se crea con la API de administración y sin confirmar: así Supabase no envía su propio correo y la cuenta queda
  // pendiente hasta que el usuario escriba el código que le enviamos nosotros.
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: values.email,
    password: values.password,
    email_confirm: false,
    user_metadata: {
      username: values.username,
      country: values.country,
      birth_date: values.birthDate,
      terms_accepted: values.terms === "on",
      privacy_accepted: values.privacy === "on",
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { fieldErrors: { email: "Ya existe una cuenta con este correo." } };
    }
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "La contraseña es demasiado débil. Prueba con una diferente." } };
    }
    return { error: "No pudimos crear tu cuenta. Intenta de nuevo." };
  }

  // Si el correo no sale, en la página de verificación se puede pedir otro.
  await issueAndSendCode(admin, data.user.id, values.email, "verify");
  await setPendingUser(data.user.id);
  redirect("/verificar-correo");
}
