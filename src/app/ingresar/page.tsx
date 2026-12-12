import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthNotice } from "@/components/molecules/AuthNotice";
import { GoogleButton } from "@/components/molecules/GoogleButton";
import { RotatingText } from "@/components/molecules/RotatingText";
import { LoginForm } from "@/components/organisms/LoginForm";
import { AuthTemplate } from "@/components/templates/AuthTemplate";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Ingresar",
  description: "Ingresa a tu cuenta de Libtual para ver tu estantería virtual, ordenar tus libros y seguir sumando lecturas.",
  path: "/ingresar",
});

const LOGIN_PHRASES = [
  "Ingresa para llenar tu estantería con tus libros favoritos",
  "¿Leíste algo nuevo? ¡Agrégalo a tu estantería y comparte tu opinión!",
  "No dejes llenar de polvo tu estantería. ¡Agrega tus nuevos descubrimientos!",
  "Tu próxima gran lectura podría estar en la estantería de alguien más. ¡Descúbrela!",
  "Cada libro que lees cuenta una historia. Guárdala en tu estantería.",
] as const;

type LoginPageProps = { searchParams: Promise<{ error?: string | string[]; aviso?: string | string[] }> };

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <AuthTemplate
      title="Ingresa a tu cuenta"
      brandTitle="¡Qué placer verte de nuevo!"
      brandDescription={<RotatingText phrases={LOGIN_PHRASES} />}
      formSide="left"
    >
      <Suspense fallback={<GoogleButton />}>
        <GoogleSection searchParams={searchParams} />
      </Suspense>
      <LoginForm />
      <p className="text-center text-foreground/80">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4">
          Regístrate
        </Link>
      </p>
    </AuthTemplate>
  );
}

// Los avisos se deciden en el servidor (no con useSearchParams en el cliente): llegan en la misma respuesta, antes de
// que se pinte la página, y el formulario no salta al hidratar. aviso=contrasena: la contraseña cambió al recuperarla.
async function GoogleSection({ searchParams }: Pick<LoginPageProps, "searchParams">) {
  const { error, aviso } = await searchParams;
  return (
    <>
      <AuthNotice value={aviso} accept="contrasena" />
      <GoogleButton error={error === "google"} />
    </>
  );
}
