import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/atoms/Button";
import { RotatingText } from "@/components/molecules/RotatingText";
import { BrandPanel } from "@/components/organisms/BrandPanel";
import { MainTemplate } from "@/components/templates/MainTemplate";
import { HOME_DESCRIPTION, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ description: HOME_DESCRIPTION, path: "/" });

export default function Home() {
  return (
    <MainTemplate showSignIn>
      {/* Mobile-first: hero centrado; desde lg, texto a la izquierda y panel de marca a la derecha. */}
      <section className="flex flex-1 flex-col items-center justify-center gap-6 text-center lg:grid lg:grid-cols-2 lg:gap-16 lg:text-left">
        <div className="flex flex-col items-center gap-6 lg:items-start">
          {/* La letra que alterna (o/a) solo tiene como texto la actual: el título se lee "Bienvenido a Libtual". */}
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl lg:text-6xl">
            <span className="whitespace-nowrap">
              Bienvenid
              <RotatingText phrases={["o", "a"]} intervalMs={5_000} animationMs={300} inline />
            </span>{" "}
            a Libtual
          </h1>
          <p className="max-w-md text-lg text-foreground/80 lg:max-w-xl lg:text-xl">
            Libtual es tu estantería virtual: guarda los libros que has leído, los que estás leyendo y los que quieres leer.
            Comparte tu opinión y descubre tu próximo favorito en las estanterías de otros lectores.
          </p>
          <Link href="/registro" className={buttonClasses()}>
            Comenzar
          </Link>
        </div>
        <BrandPanel
          className="hidden lg:flex"
          title="¡Empieza a armar tu estantería!"
          description="Crea tu cuenta y llena tus estantes con tus libros favoritos."
        />
      </section>
    </MainTemplate>
  );
}
