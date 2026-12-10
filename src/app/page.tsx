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
      {/* Puntos de detención del scroll (ver globals.css): el inicio de la página y, más abajo, la pantalla de funciones. Van
          en elementos que no se animan: Chrome calcula la detención con la posición ya movida por el parallax. */}
      <span data-snap-start aria-hidden="true" />
      {/* Primera pantalla: el hero y, al pie, la flecha hacia las funciones. El alto mínimo es el de la pantalla menos el
          header (65 px) y el padding superior del main. Desde 2xl el main tiene zoom 1.3 (y el header mide 84.5 px), así
          que el alto se divide entre 1.3. data-home-scroll y data-parallax activan en globals.css la detención del scroll
          y el parallax de la portada. */}
      <div
        data-home-scroll
        data-parallax="hero"
        className="flex min-h-[calc(100svh-65px-3rem)] flex-col 2xl:min-h-[calc((100svh-84.5px)/1.3-3rem)]"
      >
        {/* Mobile-first: hero centrado; desde lg, texto a la izquierda y panel de marca a la derecha. */}
        <section className="flex flex-1 flex-col items-center justify-center gap-6 text-center lg:grid lg:grid-cols-2 lg:gap-16 lg:text-left">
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
            // En pantallas bajas (menos de 640 px de alto) el panel es más bajo, para que la flecha quepa en la primera pantalla.
          className="hidden lg:flex [@media(height<40rem)]:min-h-[22rem]"
            title="¡Empieza a armar tu estantería!"
            description="Crea tu cuenta y llena tus estantes con tus libros favoritos."
          />
        </section>
        <a
          href="#funciones"
          aria-label="Ver qué puedes hacer en Libtual"
          className="mx-auto mt-6 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/80 transition hover:text-foreground motion-safe:animate-bounce"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-7"
          >
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </a>
      </div>
      {/* Una pantalla bajo el header (scroll-pt-17; desde 2xl scroll-pt-22 y el zoom 1.3 del main) con la tarjeta
          centrada: al detenerse aquí, la tarjeta queda en el centro. */}
      <div
        data-snap-features
        className="mt-12 flex min-h-[calc(100svh-4.25rem)] flex-col justify-center lg:mt-16 2xl:min-h-[calc((100svh-5.5rem)/1.3)]"
      >
        <HomeFeatures />
      </div>
    </MainTemplate>
  );
}
