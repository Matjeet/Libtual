import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/atoms/Button";
import { RegisterForm } from "@/components/organisms/RegisterForm";
import { RegisterFormSkeleton } from "@/components/organisms/RegisterFormSkeleton";
import { AuthTemplate } from "@/components/templates/AuthTemplate";
import { discardIncompleteAccount } from "./actions";
import type { Country } from "@/lib/registration";
import { createClient } from "@/lib/supabase/server";

// Paso del primer ingreso con Google: no se indexa.
export const metadata: Metadata = { title: "Completa tu perfil", robots: { index: false, follow: false } };

export default function CompleteProfilePage() {
  return (
    <AuthTemplate
      title="Completa tu perfil"
      brandTitle="¡Ya casi tienes tu estantería!"
      brandDescription="Cuéntanos un poco de ti para terminar de crear tu cuenta."
      formSide="right"
    >
      <Suspense fallback={<RegisterFormSkeleton completeProfile />}>
        <CompleteProfileSection />
      </Suspense>
      {/* Por si ingresó con una cuenta de Google que no quería usar: esa cuenta sin terminar se borra. */}
      <form action={discardIncompleteAccount}>
        <Button type="submit" variant="ghost">
          Usar otra cuenta
        </Button>
      </form>
    </AuthTemplate>
  );
}

// Solo para quien tiene sesión y todavía no tiene perfil (ingresó con Google por primera vez).
async function CompleteProfileSection() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/ingresar");

  const [{ data: profile }, { data, error }] = await Promise.all([
    supabase.from("profiles").select("id").eq("id", auth.claims.sub).maybeSingle(),
    supabase.from("countries").select("code, name, adult_age").order("name"),
  ]);
  if (profile) redirect("/inicio");

  if (error) return <p className="text-danger" role="alert">No pudimos cargar el formulario. Intenta de nuevo más tarde.</p>;

  const countries: Country[] = data.map((row) => ({ code: row.code, name: row.name, adultAge: row.adult_age }));
  return <RegisterForm countries={countries} completeProfile />;
}
