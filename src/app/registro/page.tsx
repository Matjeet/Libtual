import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleButton } from "@/components/molecules/GoogleButton";
import { RegisterForm } from "@/components/organisms/RegisterForm";
import { RegisterFormSkeleton } from "@/components/organisms/RegisterFormSkeleton";
import { AuthTemplate } from "@/components/templates/AuthTemplate";
import type { Country } from "@/lib/registration";
import { pageMetadata } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = pageMetadata({
  title: "Registro",
  description: "Crea tu cuenta en Libtual y arma tu librería virtual: guarda tus libros, marca qué estás leyendo y comparte tu opinión con otros lectores.",
  path: "/registro",
});

export default function RegisterPage() {
  return (
    <AuthTemplate
      title="Crea tu cuenta"
      brandTitle="¡Fantástico! Estás a solo un paso de tener tu librería"
      brandDescription="Crea tu cuenta para empezar."
      formSide="right"
      showSignIn
    >
      {/* Los errores del ingreso con Google se muestran en /ingresar. */}
      <GoogleButton />
      <Suspense fallback={<RegisterFormSkeleton />}>
        <RegisterSection />
      </Suspense>
    </AuthTemplate>
  );
}

async function RegisterSection() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("countries").select("code, name, adult_age").order("name");

  if (error) return <p className="text-danger" role="alert">No pudimos cargar el formulario. Intenta de nuevo más tarde.</p>;

  const countries: Country[] = data.map((row) => ({ code: row.code, name: row.name, adultAge: row.adult_age }));
  return <RegisterForm countries={countries} />;
}
