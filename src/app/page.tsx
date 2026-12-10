import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/atoms/Button";
import { RotatingText } from "@/components/molecules/RotatingText";
import { BrandPanel } from "@/components/organisms/BrandPanel";
import { HomeFeatures } from "@/components/organisms/HomeFeatures";
import { MainTemplate } from "@/components/templates/MainTemplate";
import { HOME_DESCRIPTION, homeJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ description: HOME_DESCRIPTION, path: "/" });

export default function Home() {
  return (
    <MainTemplate showSignIn>
      {/* Datos estructurados (JSON-LD): Libtual como sitio y aplicación web gratuita. homeJsonLd ya escapa el <. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: homeJsonLd() }} />
      {/* Mobile-first: hero centrado; desde lg, texto a la izquierda y panel de marca a la derecha. El alto mínimo es el
          de la pantalla menos el header (65 px) y el padding superior del main: las funciones aparecen al bajar. Desde
          2xl el main tiene zoom 1.3 (y el header mide 84.5 px), así que el alto se divide entre 1.3. */}
      <section className="flex min-h-[calc(100svh-65px-3rem)] flex-col items-center justify-center gap-6 text-center lg:grid lg:grid-cols-2 lg:gap-16 lg:text-left 2xl:min-h-[calc((100svh-84.5px)/1.3-3rem)]">
        <div className="flex flex-col items-center gap-6 lg:items-start">
          {/* La letra que alterna (o/a) solo tiene como texto la actual: se lee "Bienvenido a Libtual". */}
          <p className="text-lg font-medium text-foreground/80 lg:text-xl">
            <span className="whitespace-nowrap">
              Bienvenid
              <RotatingText phrases={["o", "a"]} intervalMs={5_000} animationMs={300} inline />
            </span>{" "}
            a Libtual
          </p>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Tu estantería virtual de libros leídos y por leer</h1>
          <p className="max-w-md text-lg text-foreground/80 lg:max-w-xl lg:text-xl">
            Guarda los libros que has leído, los que estás leyendo y los que quieres leer, con tu opinión y tu cita favorita, en
            una habitación que decoras a tu gusto.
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
      <div className="mt-12 lg:mt-16">
        <HomeFeatures />
      </div>
    </MainTemplate>
  );
}
