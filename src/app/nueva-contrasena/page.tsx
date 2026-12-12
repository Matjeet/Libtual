import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { NewPasswordForm } from "@/components/organisms/NewPasswordForm";
import { NewPasswordFormSkeleton } from "@/components/organisms/NewPasswordFormSkeleton";
import { AuthTemplate } from "@/components/templates/AuthTemplate";
import { getRecoveryToken, recoveryUserFromToken } from "@/lib/password-recovery";
import { createAdminClient } from "@/lib/supabase/admin";

// Paso de la recuperación de la contraseña: no se indexa.
export const metadata: Metadata = { title: "Elige una contraseña nueva", robots: { index: false, follow: false } };

export default function NewPasswordPage() {
  return (
    <AuthTemplate
      title="Elige una contraseña nueva"
      brandTitle="¡Ya casi vuelves a tu estantería!"
      brandDescription="Elige una contraseña nueva para tu cuenta. Al guardarla se cerrará tu sesión en los demás dispositivos."
      formSide="right"
      showSignIn
    >
      <Suspense fallback={<NewPasswordFormSkeleton />}>
        <NewPasswordSection />
      </Suspense>
    </AuthTemplate>
  );
}

// Solo llega aquí quien escribió el código de recuperación correcto (la cookie lo indica) y todavía no venció.
async function NewPasswordSection() {
  // El vencimiento se compara con la hora actual: esto se resuelve en cada request, no al prerenderizar.
  await connection();
  const token = await getRecoveryToken();
  if (!token || !(await recoveryUserFromToken(createAdminClient(), token))) redirect("/ingresar");
  return <NewPasswordForm />;
}
