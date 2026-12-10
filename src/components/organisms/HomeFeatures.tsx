import Link from "next/link";
import { buttonClasses } from "@/components/atoms/Button";

// Lo que la app hace hoy, dicho desde quien la usa. No se describen funciones que todavía no existan.
const FEATURES = [
  {
    title: "Registra tus lecturas",
    text: "Agrega cada libro con su título, autor, año, páginas y género, y márcalo como pendiente, leyendo o terminado. Así sabes siempre qué terminaste y qué sigue.",
  },
  {
    title: "Escribe tu opinión y tus citas",
    text: "Guarda lo que pensaste de cada libro y la frase que no quieres olvidar. Tu comentario y tu cita quedan junto al libro, para releerlos cuando quieras.",
  },
  {
    title: "Ordena tu estantería a tu gusto",
    text: "Elige los colores y las letras de cada libro, acomódalos a mano, ordénalos por fecha y fíltralos por género desde la pizarra de tu habitación.",
  },
  {
    title: "Decora tu habitación",
    text: "Elige en el mercado de arte las imágenes de los cuadros que cuelgan en tus paredes y haz que tu habitación se sienta tuya.",
  },
];

// Funciones de la portada, debajo del hero. Va sobre una tarjeta sólida (como las páginas legales) porque el fondo
// animado no deja leer texto largo. En celular ocupa todo el ancho; desde sm es una tarjeta redondeada.
export function HomeFeatures() {
  return (
    <section
      aria-labelledby="funciones"
      data-parallax="features"
      className="-mx-4 flex flex-col gap-8 bg-card px-4 py-10 shadow-sm sm:mx-0 sm:rounded-2xl sm:p-10 sm:shadow-lg sm:ring-1 sm:ring-foreground/10"
    >
      <h2 id="funciones" className="text-2xl font-semibold tracking-tight md:text-3xl">
        Qué puedes hacer en tu estantería virtual
      </h2>
      <ul className="grid gap-8 sm:grid-cols-2 sm:gap-x-10">
        {FEATURES.map(({ title, text }) => (
          <li key={title} className="flex flex-col gap-2">
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="leading-7 text-foreground/80">{text}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="leading-7">Libtual es gratis y funciona en el navegador de tu celular o de tu computador.</p>
        <Link href="/registro" className={buttonClasses("primary", "shrink-0")}>
          Crear mi estantería
        </Link>
      </div>
    </section>
  );
}
