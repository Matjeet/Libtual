"use server";

import { redirect } from "next/navigation";
import type { RegisterState } from "@/app/registro/actions";
import { signOut } from "@/lib/auth";
import { validateAll, type Country, type ProfileField, type ProfileValues } from "@/lib/registration";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Crea el perfil de quien ingresó con Google: mismas reglas que el registro, sin correo ni contraseña.
export async function completeProfile(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const read = (key: ProfileField) => String(formData.get(key) ?? "");
  const values: ProfileValues = {
    username: read("username").trim(),
    country: read("country"),
    birthDate: read("birthDate"),
    terms: read("terms"),
    privacy: read("privacy"),
  };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/ingresar");

  // El país y su mayoría de edad salen de la base de datos, nunca del cliente.
  const { data: row } = values.country
    ? await supabase.from("countries").select("code, name, adult_age").eq("code", values.country).maybeSingle()
    : { data: null };
  const country: Country | undefined = row ? { code: row.code, name: row.name, adultAge: row.adult_age } : undefined;

  const fieldErrors = validateAll(values, { country });
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const { data: available, error: rpcError } = await supabase.rpc("is_username_available", { p_username: values.username });
  if (rpcError) return { error: "No pudimos guardar tus datos. Intenta de nuevo." };
  if (!available) return { fieldErrors: { username: "Ese nombre de usuario ya está en uso. Prueba con otro." } };

  const { error } = await supabase.rpc("complete_own_profile", {
    p_username: values.username,
    p_country: values.country,
    p_birth_date: values.birthDate,
    p_terms: values.terms === "on",
    p_privacy: values.privacy === "on",
  });

  if (error) {
    // 23505: el nombre lo tomó otra persona justo ahora, o el perfil ya existía (otra pestaña lo completó).
    if (error.code === "23505") {
      const { data: profile } = await supabase.from("profiles").select("id").eq("id", auth.claims.sub).maybeSingle();
      if (profile) redirect("/inicio");
      return { fieldErrors: { username: "Ese nombre de usuario ya está en uso. Prueba con otro." } };
    }
    return { error: "No pudimos guardar tus datos. Intenta de nuevo." };
  }

  redirect("/inicio");
}

// "Usar otra cuenta": quien ingresó con Google y no completó su perfil no aceptó los términos ni la privacidad, así que
// su cuenta se borra con lo que entregó Google (la privacidad lo promete). Una cuenta con perfil nunca se borra aquí.
export async function discardIncompleteAccount() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (auth?.claims) {
    const { data: profile, error } = await supabase.from("profiles").select("id").eq("id", auth.claims.sub).maybeSingle();
    if (!profile && !error) {
      const { error: deleteError } = await createAdminClient().auth.admin.deleteUser(auth.claims.sub);
      // Las sesiones ya no existen en Supabase: basta con borrar las cookies. Si no se pudo borrar, lo hace la limpieza
      // diaria a los 7 días.
      if (!deleteError) {
        await supabase.auth.signOut({ scope: "local" });
        redirect("/");
      }
    }
  }
  await signOut();
}
