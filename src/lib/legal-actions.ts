"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { LegalDocs } from "@/lib/legal";
import { validateField } from "@/lib/registration";
import { createClient } from "@/lib/supabase/server";

export type AcceptLegalState = { error?: string; fieldErrors?: { terms?: string; privacy?: string } };

// Guarda que el usuario acepta las versiones vigentes de los documentos que cambiaron (docs, ligado por el modal).
// La base exige igual cada documento que cambió, aunque docs llegue alterado desde el cliente.
export async function acceptLegal(docs: LegalDocs, _prev: AcceptLegalState, formData: FormData): Promise<AcceptLegalState> {
  const values = { terms: String(formData.get("terms") ?? ""), privacy: String(formData.get("privacy") ?? "") };
  const fieldErrors: AcceptLegalState["fieldErrors"] = {};
  if (docs.terms) fieldErrors.terms = validateField("terms", values);
  if (docs.privacy) fieldErrors.privacy = validateField("privacy", values);
  if (fieldErrors.terms || fieldErrors.privacy) return { fieldErrors };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/ingresar");

  const { error } = await supabase.rpc("accept_current_legal", { p_terms: values.terms === "on", p_privacy: values.privacy === "on" });
  if (error) return { error: "No pudimos guardar tu aceptación. Intenta de nuevo." };

  // /inicio vuelve a leer must_accept_legal (ya en false) y deja de mostrar el modal.
  refresh();
  return {};
}
