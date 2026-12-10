"use server";

import { redirect } from "next/navigation";
import { validateAll } from "@/lib/registration";
import { createClient } from "@/lib/supabase/server";

export type AcceptLegalState = { error?: string; fieldErrors?: { terms?: string; privacy?: string } };

// Guarda que quien aceptó una versión anterior de los términos o de la privacidad acepta las vigentes.
export async function acceptLegal(_prev: AcceptLegalState, formData: FormData): Promise<AcceptLegalState> {
  const values = { terms: String(formData.get("terms") ?? ""), privacy: String(formData.get("privacy") ?? "") };
  const fieldErrors = validateAll(values);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/ingresar");

  const { error } = await supabase.rpc("accept_current_legal", { p_terms: true, p_privacy: true });
  if (error) return { error: "No pudimos guardar tu aceptación. Intenta de nuevo." };

  redirect("/inicio");
}
