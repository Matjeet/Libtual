"use server";

import { redirect } from "next/navigation";
import { clearRecoveryCookie } from "@/lib/password-recovery";
import { createClient } from "@/lib/supabase/server";

// Cierra la sesión (borra las cookies de Supabase) y lleva a la página inicial. También borra el permiso de cambiar la
// contraseña, si quedó uno: en un equipo compartido, quien llegue después podría usarlo en /nueva-contrasena.
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await clearRecoveryCookie();
  redirect("/");
}
