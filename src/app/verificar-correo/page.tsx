import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { VerifyEmailForm } from "@/components/organisms/VerifyEmailForm";
import { VerifyEmailFormSkeleton } from "@/components/organisms/VerifyEmailFormSkeleton";
import { AuthTemplate } from "@/components/templates/AuthTemplate";
import { codeExpiresAt, getPendingUser } from "@/lib/email-verification";
import { createAdminClient } from "@/lib/supabase/admin";

// Paso intermedio del registro: no se indexa.
export const metadata: Metadata = { title: "Confirma tu correo", robots: { index: false, follow: false } };

export default function VerifyEmailPage() {
  return (
    <AuthTemplate
      title="Confirma tu correo"
      brandTitle="¡Ya casi tienes tu estantería!"
      brandDescription="Solo falta confirmar que el correo es tuyo."
      formSide="right"
      showSignIn
    >
      <Suspense fallback={<VerifyEmailFormSkeleton />}>
        <VerifySection />
      </Suspense>
    </AuthTemplate>
  );
}

// Solo llega aquí quien acaba de registrarse o ingresar sin haber confirmado el correo (la cookie lo indica).
async function VerifySection() {
  const userId = await getPendingUser();
  if (!userId) redirect("/ingresar");

  const admin = createAdminClient();
  const { data } = await admin.auth.admin.getUserById(userId);
  if (!data.user?.email || data.user.email_confirmed_at) redirect("/ingresar");

  return <VerifyEmailForm email={data.user.email} expiresAt={await codeExpiresAt(admin, userId)} />;
}
